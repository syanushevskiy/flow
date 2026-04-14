/**
 * Operating mode that determines which action buttons a flow (and every
 * node within it) exposes.
 *
 * - `"read"`   — view-only, renders a "Display" button on each node.
 * - `"edit"`   — authoring, renders "Settings" and "Link stage" buttons.
 * - `"submit"` — execution-time, renders "Submit" and "Monitor" buttons.
 */
export type FlowMode = "read" | "edit" | "submit";

/** A single action button that the host can attach to a flow node. */
export interface FlowNodeAction {
  /** Identifier sent back to the host when the action is clicked. */
  actionId: string;
  /** Button label text. */
  label: string;
  /** Optional icon name (maps to a lucide-react icon in the editor). */
  icon?: string;
}

export interface HierarchyNode {
  id: string;
  type: string;
  label: string;
  data: Record<string, unknown>;
  children?: HierarchyNode[];
  actions?: FlowNodeAction[];
}

export interface FlowNode {
  id: string;
  type: string;
  position: { x: number; y: number };
  data: Record<string, unknown>;
  actions?: FlowNodeAction[];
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
