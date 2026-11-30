import { useEffect } from "react";
import { useSnapshot } from "valtio";
import { useReactFlow } from "@xyflow/react";
import { selectionState } from "../stores/selection.store";
import { clearElementSelection } from "../stores/flow.store";

/**
 * When the panel selection clears (e.g. the Properties form is closed by
 * Esc, ×, Save or a press outside the canvas), clear the canvas selection
 * too — so the highlight disappears and re-selecting the *same* element
 * fires `onSelectionChange` again (which reopens the form).
 *
 * Two sources must be cleared: a node's `selected` flag lives in the
 * controlled `flowState` (written by `applyNodeChanges`), while an edge
 * selected via its label lives only in React Flow's internal store (set by
 * `setEdges`). Clear both.
 *
 * Must be called inside a `ReactFlowProvider`.
 */
export function useClearRfSelectionOnDeselect(): void {
  const { selectedNodeId, selectedEdgeId } = useSnapshot(selectionState);
  const { setNodes, setEdges } = useReactFlow();

  useEffect(() => {
    if (selectedNodeId || selectedEdgeId) return;
    clearElementSelection();
    setNodes((ns) =>
      ns.some((n) => n.selected) ? ns.map((n) => ({ ...n, selected: false })) : ns,
    );
    setEdges((es) =>
      es.some((e) => e.selected) ? es.map((e) => ({ ...e, selected: false })) : es,
    );
  }, [selectedNodeId, selectedEdgeId, setNodes, setEdges]);
}
