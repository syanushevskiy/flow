import { useCallback, useContext } from "react";
import { useSnapshot } from "valtio";
import type { FlowParent } from "com.db.tws.xsight.flow.api";
import { flowState } from "../stores/flow.store";
import { EditorContext } from "../providers/editor.provider";

/**
 * Wires the back-to-parent pill in the canvas. Reads `flowState.parent`
 * (set by `syncFromIframe` from `FlowDocument.parent`) and provides an
 * `onBack` handler that emits `FLOW_BACK` with the parent's `flowId`
 * via the editor's event channel. Returns `null` for `parent` when the
 * loaded flow has no parent — the consumer should render nothing in
 * that case.
 *
 * Parent reference is document-level navigation metadata, so it lives
 * in `flowState` (alongside nodes / edges / viewport that come from
 * the same `FlowDocument`), not in `uiPrefsState`.
 */
export function useParentFlow(): {
  parent: FlowParent | null;
  onBack: () => void;
} {
  const snap = useSnapshot(flowState);
  const editor = useContext(EditorContext);

  const parent: FlowParent | null = snap.parent
    ? { name: snap.parent.name, flowId: snap.parent.flowId }
    : null;

  const onBack = useCallback(() => {
    if (parent && editor) {
      editor.sendEvent({ type: "FLOW_BACK", payload: { flowId: parent.flowId } });
    }
  }, [parent, editor]);

  return { parent, onBack };
}
