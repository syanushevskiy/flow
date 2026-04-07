import { useCoreEditor, useCoreFlow } from "@flow/client";

export function useEditorSidebar() {
  const { selectedNodeId, expandedPanels, togglePanel } = useCoreEditor();
  const { nodes } = useCoreFlow();

  const selectedNode = selectedNodeId ? nodes.find((n) => n.id === selectedNodeId) ?? null : null;

  return {
    selectedNode,
    expandedPanels,
    togglePanel,
  };
}
