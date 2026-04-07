import { proxy } from "valtio";
import type { FlowNode, FlowEdge, Viewport, HierarchyNode } from "@flow/core";
import type { FlowData } from "@flow/api";
import { deriveFlowState } from "@flow/core";

export interface FlowState {
  nodes: FlowNode[];
  edges: FlowEdge[];
  viewport: Viewport;
  selectedNodeIds: string[];
}

export const flowState = proxy<FlowState>({
  nodes: [],
  edges: [],
  viewport: { x: 0, y: 0, zoom: 1 },
  selectedNodeIds: [],
});

export function getSelectedNodes(state: FlowState): FlowNode[] {
  const selected = new Set(state.selectedNodeIds);
  return state.nodes.filter((n) => selected.has(n.id));
}

export function setHierarchy(hierarchy: HierarchyNode[]) {
  const derived = deriveFlowState(hierarchy);
  flowState.nodes = derived.nodes;
  flowState.edges = derived.edges;
  flowState.viewport = derived.viewport;
}

/**
 * Sets flow state from a FlowData object.
 * - Always derives nodes (positions) from the hierarchy.
 * - Uses provided edges if present, otherwise derives from hierarchy.
 * - Uses provided viewport if present, otherwise auto-fits.
 */
export function setFlowData(flowData: FlowData) {
  const derived = deriveFlowState(flowData.nodes);
  flowState.nodes = derived.nodes;
  flowState.edges = flowData.edges ?? derived.edges;
  flowState.viewport = flowData.viewport ?? derived.viewport;
}

export function addNode(node: FlowNode) {
  flowState.nodes.push(node);
}

export function removeNode(nodeId: string) {
  flowState.nodes = flowState.nodes.filter((n) => n.id !== nodeId);
  flowState.edges = flowState.edges.filter((e) => e.source !== nodeId && e.target !== nodeId);
  flowState.selectedNodeIds = flowState.selectedNodeIds.filter((id) => id !== nodeId);
}

export function updateNodePosition(nodeId: string, position: { x: number; y: number }) {
  const node = flowState.nodes.find((n) => n.id === nodeId);
  if (node) node.position = position;
}

export function selectNodes(nodeIds: string[]) {
  flowState.selectedNodeIds = nodeIds;
}

export function setViewport(viewport: Viewport) {
  flowState.viewport = viewport;
}

export function resetFlow() {
  flowState.nodes = [];
  flowState.edges = [];
  flowState.viewport = { x: 0, y: 0, zoom: 1 };
  flowState.selectedNodeIds = [];
}
