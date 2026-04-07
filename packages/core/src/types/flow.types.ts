export interface HierarchyNode {
  id: string;
  type: string;
  label: string;
  data: Record<string, unknown>;
  children?: HierarchyNode[];
}

export interface FlowNode {
  id: string;
  type: string;
  position: { x: number; y: number };
  data: Record<string, unknown>;
}

export interface FlowEdge {
  id: string;
  source: string;
  target: string;
  type?: string;
  data?: Record<string, unknown>;
}

export interface Viewport {
  x: number;
  y: number;
  zoom: number;
}

export interface DerivedFlowState {
  nodes: FlowNode[];
  edges: FlowEdge[];
  viewport: Viewport;
}
