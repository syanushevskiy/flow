import { useCallback, useContext, useEffect, useMemo, useState } from "react";
import type { EdgeCondition, FlowEdge } from "com.db.tws.xsight.flow.api";
import { conditionToCel } from "com.db.tws.xsight.flow.core";
import { EditorContext } from "../providers/editor.provider";
import { updateEdgeProperties } from "../stores/flow.store";
import {
  applyDataEntries,
  buildDataEntries,
  type PropertyEntry,
  type UsePropertiesFormReturn,
} from "./use-properties-form";

const LABEL_ROW_ID = "edge:label";
const CONDITION_ROW_ID = "edge:condition";

/**
 * `routing` is ELK's per-edge geometry and `condition` is the structured
 * branching AST — neither is an authored free-form `data` entry, so the form
 * hides them from the raw rows (and `buildDataEntries` re-applies them
 * untouched on save). `condition` is surfaced separately as a derived,
 * read-only CEL field (see below).
 */
const isReservedEdgeDataKey = (key: string): boolean => key === "routing" || key === "condition";

const isEdgeCondition = (value: unknown): value is EdgeCondition =>
  !!value &&
  typeof value === "object" &&
  typeof (value as { expression?: unknown }).expression === "object" &&
  (value as { expression?: unknown }).expression !== null;

/** Compile a stored condition to CEL for display; never throw in the panel. */
const conditionToCelSafe = (condition: EdgeCondition): string => {
  try {
    return conditionToCel(condition);
  } catch {
    return "";
  }
};

export interface UseEdgePropertiesFormOptions {
  edge: FlowEdge;
  mode: "edit" | "display";
}

/**
 * Edge counterpart to {@link import("./use-properties-form").usePropertiesForm}.
 * Surfaces the edge's free-text `label`, a derived read-only **Condition**
 * field (the structured `data.condition` AST compiled to a CEL string), and
 * any remaining editable `data` entries — reusing the shared `PropertyRow`
 * render layer. The save handler writes through `updateEdgeProperties` and
 * emits `EDGE_UPDATED`; the `condition`/`routing` keys round-trip untouched.
 */
export function useEdgePropertiesForm({
  edge,
  mode,
}: UseEdgePropertiesFormOptions): UsePropertiesFormReturn {
  const editor = useContext(EditorContext);

  const initial = useMemo(() => {
    const rows: PropertyEntry[] = [
      {
        rowId: LABEL_ROW_ID,
        source: "edge:label",
        label: "Label",
        type: "text",
        value: edge.label ?? "",
      },
    ];

    const condition = edge.data?.condition;
    if (isEdgeCondition(condition)) {
      rows.push({
        rowId: CONDITION_ROW_ID,
        source: "edge:condition",
        label: "Condition",
        // Derived from the structured AST — read-only even in edit mode.
        type: "text",
        value: conditionToCelSafe(condition),
        readOnly: true,
      });
    }

    const { entries: dataRows, hidden } = buildDataEntries(edge.data, isReservedEdgeDataKey);
    return { entries: [...rows, ...dataRows], hidden };
  }, [edge.label, edge.data]);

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

  const handleSave = useCallback(() => {
    const label = entries.find((e) => e.rowId === LABEL_ROW_ID)?.value ?? "";
    // `applyDataEntries` only folds back `data:*` rows; `edge:condition` (and
    // `routing`) live in `hidden` and round-trip untouched.
    const data = applyDataEntries(entries, hidden);
    // `updateEdgeProperties` returns a plain (deep-cloned) edge, so the event
    // payload is structured-clone-safe for the postMessage to the host.
    const updated = updateEdgeProperties(edge.id, { label, data });
    if (updated && editor) {
      editor.sendEvent({
        type: "EDGE_UPDATED",
        payload: { edgeId: updated.id, edge: updated },
      });
    }
  }, [editor, entries, hidden, edge.id]);

  return {
    entries,
    readOnly: mode === "display",
    updateEntryValue,
    handleSave,
  };
}
