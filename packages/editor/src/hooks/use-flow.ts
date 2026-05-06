import { useMemo } from "react";
import { useSnapshot } from "valtio";
import { flowState, getSelectedNodes, selectNodes, setViewport } from "../stores/flow.store";
import type { FixedLayoutNode, FlowEdge, Viewport } from "com.db.tws.xsight.flow.core";

export interface UseInternalFlowReturn {
  nodes: FixedLayoutNode[];
  edges: FlowEdge[];
  viewport: Viewport;
  selectedNodes: FixedLayoutNode[];
  nodeCount: number;
  edgeCount: number;
  hasSelection: boolean;
  selectNodes: (nodeIds: string[]) => void;
  setViewport: (viewport: Viewport) => void;
}

export function useInternalFlow(): UseInternalFlowReturn {
  const snap = useSnapshot(flowState);

  const selectedNodes = useMemo(() => getSelectedNodes(snap as typeof flowState), [snap]);

  return {
    nodes: snap.nodes as FixedLayoutNode[],
    edges: snap.edges as FlowEdge[],
    viewport: snap.viewport as Viewport,
    selectedNodes,
    nodeCount: snap.nodes.length,
    edgeCount: snap.edges.length,
    hasSelection: snap.selectedNodeIds.length > 0,
    selectNodes,
    setViewport,
  };
}
