import { useCallback, useContext } from "react";
import { useSnapshot } from "valtio";
import { clearPendingFocus, executionState } from "../stores/execution.store";
import { EditorContext } from "../providers/editor.provider";

/**
 * Wires the "Viewing {context}" focus pill. Reads `executionState.focus`
 * (set when the host answers `CONTEXT_SELECTED` with a focused
 * `EXECUTION_STATE`) and provides an `onBack` handler that emits
 * `CONTEXT_BACK`. The editor does NOT clear focus locally — the host is
 * authoritative and answers with the aggregate overlay, exactly like the
 * subflow `FLOW_BACK` → `FLOW_DATA` round-trip.
 */
export function useContextFocus(): {
  focus: { contextId: string; label: string } | null;
  onBack: () => void;
} {
  const snap = useSnapshot(executionState);
  const editor = useContext(EditorContext);

  const focus = snap.focus ? { contextId: snap.focus.contextId, label: snap.focus.label } : null;

  const onBack = useCallback(() => {
    if (!focus || !editor) return;
    // Back abandons any selection still awaiting its focused snapshot —
    // a dangling pending marker would drop the next host-initiated focus.
    clearPendingFocus();
    editor.sendEvent({ type: "CONTEXT_BACK", payload: { contextId: focus.contextId } });
  }, [focus?.contextId, editor]);

  return { focus, onBack };
}
