/**
 * Operating mode that determines which action buttons a flow (and every
 * node within it) exposes.
 *
 * - `"read"`   — view-only, renders a "Display" button on each node.
 * - `"edit"`   — authoring, renders "Settings" and "Link stage" buttons.
 * - `"submit"` — execution-time, renders "Submit" and "Monitor" buttons.
 */
export type FlowMode = "read" | "edit" | "submit";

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
