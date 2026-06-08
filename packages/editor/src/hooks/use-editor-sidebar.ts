import { useEditor } from "./use-editor";
import { useInternalFlow } from "./use-flow";
import { resetSelection } from "../stores/selection.store";

export function useEditorSidebar() {
  const { selectedNodeId, selectedEdgeId, mode } = useEditor();
  const { nodes, edges } = useInternalFlow();

  const selectedNode = selectedNodeId ? (nodes.find((n) => n.id === selectedNodeId) ?? null) : null;
  const selectedEdge = selectedEdgeId ? (edges.find((e) => e.id === selectedEdgeId) ?? null) : null;

  return {
    selectedNode,
    selectedEdge,
    mode,
    /** Clears the panel's selection — closes the drawer. */
    clearSelection: resetSelection,
  };
}
