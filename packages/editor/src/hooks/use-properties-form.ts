import { useCallback, useContext, useEffect, useMemo, useState } from "react";
import type { FixedLayoutNode } from "com.db.tws.xsight.flow.api";
import { EditorContext } from "../providers/editor.provider";
import { updateNodeProperties } from "../stores/flow.store";
import { isAppendixEntryShape } from "./appendix-entry";
import { collectPropertyChanges } from "./property-changes.utils";
import type { ConditionBuilderState } from "./use-condition-builder";

/**
 * Property entry types surfaced to the editor:
 *  - `text` — single-line text input
 *  - `pre` / `sql` — multi-line monospace textarea, whitespace preserved
 *  - `number` — numeric input (inferred for raw entries)
 *  - `boolean` — true/false select (inferred for raw entries)
 *
 * The first three mirror `AppendixEntry.type`. `number`/`boolean` come
 * from raw key→value entries we infer the type for.
 */
export type EntryType = "text" | "pre" | "sql" | "number" | "boolean";

/**
 * `top:*` rows mirror top-level fields on the node (title/subTitle/
 * description). `data:struct` rows wrap an AppendixEntry shape in
 * `node.data` and rewrap on save. `data:raw` rows write back as plain
 * key/value pairs after type coercion. `edge:label` is the single edge
 * row, produced by `useEdgePropertiesForm` (the node builders never emit
 * it; it shares the row renderer only).
 */
export type EntrySource =
  | "top:title"
  | "top:subTitle"
  | "top:description"
  | "data:struct"
  | "data:raw"
  | "edge:label"
  | "edge:condition";

export interface PropertyEntry {
  /** Stable row key — `data.*` key for entries, special id for top-level fields. */
  rowId: string;
  /** Display label — the entry's `label` for structured entries, or the data key. */
  label: string;
  type: EntryType;
  value: string;
  source: EntrySource;
  /** For `data:*` rows — original key in `node.data`. */
  dataKey?: string;
  /** Forces this row read-only even in edit mode (e.g. a derived value). */
  readOnly?: boolean;
}

const RESERVED_DATA_KEYS = new Set(["title", "subTitle", "description", "status", "actions"]);

const inferRawType = (value: unknown): EntryType => {
  if (typeof value === "number") return "number";
  if (typeof value === "boolean") return "boolean";
  return "text";
};

const stringifyValue = (value: unknown): string =>
  value === null || value === undefined
    ? ""
    : typeof value === "object"
      ? JSON.stringify(value)
      : String(value);

const coerceRawValue = (value: string, type: EntryType): unknown => {
  switch (type) {
    case "number":
      return Number.isFinite(Number(value)) ? Number(value) : 0;
    case "boolean":
      return value === "true";
    default:
      return value;
  }
};

/**
 * Turns a `data` bag into editable `data:struct` / `data:raw` rows. Shared
 * by the node and edge property forms (the only difference is which keys
 * each treats as reserved/hidden). Reserved keys are stashed in `hidden`
 * and re-applied verbatim by {@link applyDataEntries} on save.
 *
 * ⚠️ STALE for NODE appendix editing: a node's appendix now renders from its
 * rjsf `form`, not from `data` (see `appendixEntriesFromForm` / the
 * `toNodeRenderData` projection). So the `data:struct` rows this builds from
 * `{label,value,type}`-shaped `data` values no longer appear on the canvas,
 * and editing them writes to `node.data`, which the renderer ignores.
 * Migrating node property editing to an rjsf form over `node.form` is a
 * separate follow-up; this path is kept for edge `data` and legacy node `data`.
 */
export function buildDataEntries(
  data: Record<string, unknown> | undefined,
  isReserved: (key: string) => boolean,
): { entries: PropertyEntry[]; hidden: Record<string, unknown> } {
  const hidden: Record<string, unknown> = {};
  const entries: PropertyEntry[] = Object.entries(data ?? {}).flatMap(
    ([key, value]): PropertyEntry[] => {
      if (isReserved(key)) {
        hidden[key] = value;
        return [];
      }
      if (isAppendixEntryShape(value)) {
        return [
          {
            rowId: `data:${key}`,
            source: "data:struct",
            dataKey: key,
            label: value.label,
            type: (["text", "pre", "sql"].includes(value.type) ? value.type : "text") as EntryType,
            value: value.value,
          },
        ];
      }
      return [
        {
          rowId: `data:${key}`,
          source: "data:raw",
          dataKey: key,
          label: key,
          type: inferRawType(value),
          value: stringifyValue(value),
        },
      ];
    },
  );
  return { entries, hidden };
}

/**
 * Whether a row still shows exactly what {@link buildDataEntries} built it
 * from `stored` — i.e. the user left it alone.
 */
const isUntouched = (entry: PropertyEntry, stored: unknown): boolean =>
  entry.source === "data:struct"
    ? isAppendixEntryShape(stored) && stored.value === entry.value
    : stringifyValue(stored) === entry.value;

/**
 * Folds edited `data:*` rows back into a plain `data` object, re-applying
 * the `hidden` (reserved) keys untouched. Inverse of {@link buildDataEntries}.
 *
 * With `original` (the `data` the rows were built from), a row the user did
 * not change keeps its original stored value verbatim — the text round-trip
 * is lossy (an object/array value would come back as its JSON string, an
 * unusual struct `type` as `"text"`), and an untouched field must not be
 * rewritten, let alone reported as changed.
 */
export function applyDataEntries(
  entries: readonly PropertyEntry[],
  hidden: Record<string, unknown>,
  original?: Record<string, unknown>,
): Record<string, unknown> {
  const data: Record<string, unknown> = { ...hidden };
  for (const e of entries) {
    if (!e.dataKey || (e.source !== "data:struct" && e.source !== "data:raw")) continue;
    if (original && e.dataKey in original && isUntouched(e, original[e.dataKey])) {
      data[e.dataKey] = original[e.dataKey];
    } else if (e.source === "data:struct") {
      data[e.dataKey] = { label: e.label, value: e.value, type: e.type };
    } else {
      data[e.dataKey] = coerceRawValue(e.value, e.type);
    }
  }
  return data;
}

const isReservedNodeDataKey = (key: string): boolean =>
  RESERVED_DATA_KEYS.has(key) || key.startsWith("ringWave");

type EditableNodeFields = Pick<FixedLayoutNode, "title" | "subTitle" | "description" | "data">;

const buildEntries = (
  node: EditableNodeFields,
): { entries: PropertyEntry[]; hidden: Record<string, unknown> } => {
  const top: PropertyEntry[] = [
    {
      rowId: "top:title",
      source: "top:title",
      label: "Title",
      type: "text",
      value: node.title ?? "",
    },
    {
      rowId: "top:subTitle",
      source: "top:subTitle",
      label: "Subtitle",
      type: "text",
      value: node.subTitle ?? "",
    },
    {
      rowId: "top:description",
      source: "top:description",
      label: "Description",
      type: "pre",
      value: node.description ?? "",
    },
  ];

  const { entries: data, hidden } = buildDataEntries(node.data, isReservedNodeDataKey);
  return { entries: [...top, ...data], hidden };
};

export interface UsePropertiesFormOptions {
  node: FixedLayoutNode;
  mode: "edit" | "display";
}

export interface UsePropertiesFormReturn {
  entries: readonly PropertyEntry[];
  readOnly: boolean;
  updateEntryValue: (rowId: string, value: string) => void;
  /** Saves the form; `false` when it refused (something is unfinished) and stays open. */
  handleSave: () => boolean;
  /** The edge condition builder — rendered in place of the `edge:condition` row. */
  condition?: ConditionBuilderState;
}

/**
 * All the logic for `PropertiesForm` in one place — the component is
 * just the hook call + a JSX list of `PropertyRow`s, per
 * `doc/guidelines.md`.
 *
 * Resolves the editable row set from the node, mirrors top-level fields
 * (title/subTitle/description) and detects `{label,value,type}` data
 * entries so they round-trip with their wrapper intact. The save handler
 * writes through `updateNodeProperties` and emits `NODE_UPDATED` to the
 * host.
 */
export function usePropertiesForm({
  node,
  mode,
}: UsePropertiesFormOptions): UsePropertiesFormReturn {
  const editor = useContext(EditorContext);
  // Keyed on the editable fields, not the node object: dragging, selecting
  // or re-measuring the node replaces the object (new position / `selected`
  // / `measured`) and must not wipe values typed into the open form.
  const { title, subTitle, description, data } = node;
  const initial = useMemo(
    () => buildEntries({ title, subTitle, description, data }),
    [title, subTitle, description, data],
  );

  const [entries, setEntries] = useState<PropertyEntry[]>(initial.entries);
  const [hidden, setHidden] = useState<Record<string, unknown>>(initial.hidden);

  useEffect(() => {
    setEntries(initial.entries);
    setHidden(initial.hidden);
  }, [initial]);

  const updateEntryValue = useCallback(
    (rowId: string, value: string) =>
      setEntries((prev) => prev.map((e) => (e.rowId === rowId ? { ...e, value } : e))),
    [],
  );

  const handleSave = useCallback((): boolean => {
    const top = Object.fromEntries(
      entries.filter((e) => e.source.startsWith("top:")).map((e) => [e.source.slice(4), e.value]),
    ) as { title?: string; subTitle?: string; description?: string };

    const data = applyDataEntries(entries, hidden, node.data);

    const updated = updateNodeProperties(node.id, {
      title: top.title ?? "",
      subTitle: top.subTitle || undefined,
      description: top.description || undefined,
      data,
    });
    if (updated && editor) {
      editor.sendEvent({
        type: "NODE_UPDATED",
        payload: {
          nodeId: updated.id,
          node: updated,
          // `node` is the (plain) snapshot the form was opened on — the
          // stored state before this save.
          changes: collectPropertyChanges(entries, node, updated),
        },
      });
    }
    return true;
  }, [editor, entries, hidden, node]);

  return {
    entries,
    readOnly: mode === "display",
    updateEntryValue,
    handleSave,
  };
}
