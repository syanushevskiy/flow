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

/** Free-form status string. Common values: `"success" | "running" | "failed"`. */
export type FlowNodeBaseStatus = "success" | "running" | "failed" | string;

/**
 * Base shape shared by hierarchy and layout nodes.
 *
 * Named `FlowNodeBase` (not `Node`) to avoid colliding with the global
 * DOM `Node` type — autocomplete and import refactors get confused
 * otherwise.
 */
export interface FlowNodeBase {
  id: string;
  type: string;
  title: string;
  status?: FlowNodeBaseStatus;
  subTitle?: string;
  description?: string;
  data: Record<string, unknown>;
  actions?: FlowNodeAction[];
}

/**
 * Hierarchy node — a flat node whose position is derived by the layout
 * engine (ELK). Edges are declared explicitly on the `edges` array of the
 * hierarchy `FlowData`; there is no nesting.
 */
export type HierarchyNode = FlowNodeBase;

/** Layout node — explicit position. */
export interface FixedLayoutNode extends FlowNodeBase {
  position: { x: number; y: number };
}

export interface FlowEdge {
  id: string;
  source: string;
  target: string;
  type?: string;
  /** Optional text rendered on the edge and editable in the Properties panel. */
  label?: string;
  data?: Record<string, unknown>;
}

export interface Viewport {
  x: number;
  y: number;
  zoom: number;
}

export interface DerivedFlowState {
  nodes: FixedLayoutNode[];
  edges: FlowEdge[];
  viewport: Viewport;
}
