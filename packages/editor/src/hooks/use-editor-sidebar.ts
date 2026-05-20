import { useEditor } from "./use-editor";
import { useInternalFlow } from "./use-flow";

export function useEditorSidebar() {
  const { selectedNodeId, expandedPanels, mode, togglePanel } = useEditor();
  const { nodes } = useInternalFlow();

  const selectedNode = selectedNodeId ? (nodes.find((n) => n.id === selectedNodeId) ?? null) : null;
  const isPropertiesOpen = expandedPanels.includes("properties");

  return {
    selectedNode,
    isPropertiesOpen,
    mode,
    togglePanel,
  };
}
