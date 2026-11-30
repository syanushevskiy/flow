import { useCallback, useContext, useEffect, useMemo, useState } from "react";
import type { FlowEdge } from "com.db.tws.xsight.flow.api";
import { EditorContext } from "../providers/editor.provider";
import { flowState, updateEdgeProperties } from "../stores/flow.store";
import {
  applyDataEntries,
  buildDataEntries,
  type PropertyEntry,
  type UsePropertiesFormReturn,
} from "./use-properties-form";
import { collectPropertyChanges } from "./property-changes.utils";
import { knownConditionFields } from "./condition-draft.utils";
import { useConditionBuilder } from "./use-condition-builder";

const LABEL_ROW_ID = "edge:label";
const CONDITION_ROW_ID = "edge:condition";
const CONDITION_KEY = "condition";

/**
 * `routing` is ELK's per-edge geometry and `condition` is the structured
 * branching AST — neither is an authored free-form `data` entry, so the form
 * hides them from the raw rows (and `buildDataEntries` re-applies them
 * untouched on save). `condition` is edited in the condition builder instead.
 */
const isReservedEdgeDataKey = (key: string): boolean => key === "routing" || key === CONDITION_KEY;

export interface UseEdgePropertiesFormOptions {
  edge: FlowEdge;
  mode: "edit" | "display";
}

/**
 * Edge counterpart to {@link import("./use-properties-form").usePropertiesForm}.
 * Surfaces the edge's free-text `label`, the **Condition** builder over the
 * structured `data.condition` AST (see `useConditionBuilder`), and any
 * remaining editable `data` entries — reusing the shared `PropertyRow`
 * render layer. The save handler writes through `updateEdgeProperties` and
 * emits `EDGE_UPDATED`; `routing` round-trips untouched, and so does the
 * condition unless the builder changed it. A Save with an unfinished rule is
 * refused (`handleSave` returns `false`) so nothing half-built is stored.
 */
export function useEdgePropertiesForm({
  edge,
  mode,
}: UseEdgePropertiesFormOptions): UsePropertiesFormReturn {
  const editor = useContext(EditorContext);
  const readOnly = mode === "display";

  const initial = useMemo(() => {
    const rows: PropertyEntry[] = [
      {
        rowId: LABEL_ROW_ID,
        source: "edge:label",
        label: "Label",
        type: "text",
        value: edge.label ?? "",
      },
      // Placeholder for the builder: it keeps the condition in form order and
      // lets Save report a changed condition like any other row.
      {
        rowId: CONDITION_ROW_ID,
        source: "edge:condition",
        dataKey: CONDITION_KEY,
        label: "Condition",
        type: "text",
        value: "",
      },
    ];
    const { entries: dataRows, hidden } = buildDataEntries(edge.data, isReservedEdgeDataKey);
    return { entries: [...rows, ...dataRows], hidden };
  }, [edge.label, edge.data]);

  const [entries, setEntries] = useState<PropertyEntry[]>(initial.entries);
  const [hidden, setHidden] = useState<Record<string, unknown>>(initial.hidden);

  useEffect(() => {
    setEntries(initial.entries);
    setHidden(initial.hidden);
  }, [initial]);

  // Fields the flow's conditions already test — read once when the form
  // opens; a suggestion list need not follow live edits elsewhere.
  const fieldSuggestions = useMemo(() => knownConditionFields(flowState.edges), []);

  const condition = useConditionBuilder({
    stored: edge.data?.[CONDITION_KEY],
    readOnly,
    fieldSuggestions,
  });
  const { commit } = condition;

  const updateEntryValue = useCallback(
    (rowId: string, value: string) =>
      setEntries((prev) => prev.map((e) => (e.rowId === rowId ? { ...e, value } : e))),
    [],
  );

  const handleSave = useCallback((): boolean => {
    const outcome = commit();
    if (!outcome.ok) return false;
    const label = entries.find((e) => e.rowId === LABEL_ROW_ID)?.value ?? "";
    // `applyDataEntries` only folds back `data:*` rows; `condition` (and
    // `routing`) live in `hidden` and round-trip untouched…
    const data = applyDataEntries(entries, hidden, edge.data);
    // …unless the builder changed the condition.
    if (outcome.changed) {
      if (outcome.condition) data[CONDITION_KEY] = outcome.condition;
      else delete data[CONDITION_KEY];
    }
    // `updateEdgeProperties` returns a plain (deep-cloned) edge, so the event
    // payload is structured-clone-safe for the postMessage to the host.
    const updated = updateEdgeProperties(edge.id, { label, data });
    if (updated && editor) {
      editor.sendEvent({
        type: "EDGE_UPDATED",
        payload: {
          edgeId: updated.id,
          edge: updated,
          // `edge` is the (plain) snapshot the form was opened on.
          changes: collectPropertyChanges(entries, edge, updated),
        },
      });
    }
    return true;
  }, [commit, editor, entries, hidden, edge]);

  return {
    entries,
    readOnly,
    updateEntryValue,
    handleSave,
    condition,
  };
}
