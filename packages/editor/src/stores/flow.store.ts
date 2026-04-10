import { proxy } from "valtio";
import type { FlowNode, FlowEdge, Viewport, HierarchyNode } from "com.db.tws.xsight.flow.core";
import type { FlowData } from "com.db.tws.xsight.flow.api";
import { deriveFlowState } from "com.db.tws.xsight.flow.core";
import {
  applyNodeChanges as rfApplyNodeChanges,
  applyEdgeChanges as rfApplyEdgeChanges,
  type NodeChange,
  type EdgeChange,
} from "@xyflow/react";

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
 * - If flatNodes is present and non-empty, uses them directly (exact restore).
 * - Otherwise derives nodes (positions) from the hierarchy.
 * - Uses provided edges if present, otherwise derives from hierarchy.
 * - Uses provided viewport if present, otherwise auto-fits.
 */
export function setFlowData(flowData: FlowData) {
  if (flowData.flatNodes && flowData.flatNodes.length > 0) {
    flowState.nodes = flowData.flatNodes;
    flowState.edges = flowData.edges ?? [];
    flowState.viewport = flowData.viewport ?? { x: 0, y: 0, zoom: 1 };
  } else {
    const derived = deriveFlowState(flowData.nodes);
    flowState.nodes = derived.nodes;
    flowState.edges = flowData.edges ?? derived.edges;
    flowState.viewport = flowData.viewport ?? derived.viewport;
  }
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

export function updateNodeData(nodeId: string, data: Partial<Record<string, unknown>>) {
  const node = flowState.nodes.find((n) => n.id === nodeId);
  if (node) {
    node.data = { ...node.data, ...data };
  }
}

export function addEdge(edge: FlowEdge) {
  const exists = flowState.edges.some((e) => e.source === edge.source && e.target === edge.target);
  if (!exists) {
    flowState.edges.push(edge);
  }
}

export function removeEdge(edgeId: string) {
  flowState.edges = flowState.edges.filter((e) => e.id !== edgeId);
}

export function selectNodes(nodeIds: string[]) {
  flowState.selectedNodeIds = nodeIds;
}

export function setViewport(viewport: Viewport) {
  flowState.viewport = viewport;
}

export function restoreSnapshot(snapshot: {
  nodes: FlowNode[];
  edges: FlowEdge[];
  viewport: Viewport;
}) {
  flowState.nodes = snapshot.nodes;
  flowState.edges = snapshot.edges;
  flowState.viewport = snapshot.viewport;
}

export function applyNodeChanges(changes: NodeChange[]) {
  flowState.nodes = rfApplyNodeChanges(changes, flowState.nodes) as FlowNode[];
}

export function applyEdgeChanges(changes: EdgeChange[]) {
  flowState.edges = rfApplyEdgeChanges(changes, flowState.edges) as FlowEdge[];
}

export function resetFlow() {
  flowState.nodes = [];
  flowState.edges = [];
  flowState.viewport = { x: 0, y: 0, zoom: 1 };
  flowState.selectedNodeIds = [];
}
