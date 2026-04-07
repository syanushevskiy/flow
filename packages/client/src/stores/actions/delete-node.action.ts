import { flowState, removeNode } from "../flow.store";
import { editorState } from "../editor.store";
import { pushHistory } from "../history.store";

export function deleteNodeWithHistory(nodeId: string) {
  const node = flowState.nodes.find((n) => n.id === nodeId);
  if (!node) return;

  const connectedEdges = flowState.edges.filter(
    (e) => e.source === nodeId || e.target === nodeId,
  );

  pushHistory({
    type: "DELETE_NODE",
    data: { node, edges: connectedEdges },
    timestamp: Date.now(),
  });

  removeNode(nodeId);

  if (editorState.selectedNodeId === nodeId) {
    editorState.selectedNodeId = null;
  }
}
