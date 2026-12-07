import type { JSONSchema7 } from "json-schema";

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
 * JSON Schema (draft 7) for a node's properties — the same shape as
 * react-jsonschema-form's `RJSFSchema` (draft 7 plus any extra keyword), so
 * an `RJSFSchema` value fits here unchanged.
 */
export type NodeFormSchema = JSONSchema7 & { [keyword: string]: unknown };

/** react-jsonschema-form rendering hints, keyed by property name (`"ui:widget"` and so on). */
export interface NodeFormUiSchema {
  [key: string]: unknown;
}

/**
 * Schema-driven definition of a node's structured properties, in the shape
 * react-jsonschema-form (rjsf) reads. `schema` is the JSON Schema for the
 * properties; `uiSchema` carries rjsf rendering hints. The node's appendix is
 * derived from this. Designed to grow (e.g. a future `formData`).
 *
 * A root `additionalProperties` is passed through unchanged to the host's
 * rjsf renderer (so a host can let users add ad-hoc fields) — this package
 * does not interpret it.
 *
 * Plain JSON Schema types (`@types/json-schema`), not rjsf's own: rjsf's
 * types need React's, and a host on another framework (Angular) must be able
 * to compile against these without installing React.
 */
export interface NodeForm {
  schema: NodeFormSchema;
  uiSchema?: NodeFormUiSchema;
}

/**
 * One column of a node's {@link ContextDisplay}: which key of a context
 * row's `values` to render, under what header. `pick` documents how the
 * host projects list-valued payloads into the flat string it sends
 * (`"first"` — first record only; `"all"` — joined). The editor treats it
 * as pass-through documentation; projection happens host-side.
 */
export interface ContextDisplayColumn {
  key: string;
  /** Column header; falls back to `key`. */
  label?: string;
  pick?: "first" | "all";
}

/**
 * Authored, design-time declaration of which context-payload values the
 * node's execution preview shows. The declaration gate: a `ContextRow.values`
 * key not listed here is never rendered — same doctrine as `form` (nothing
 * undeclared reaches the canvas). Lives on the node like `form` because it
 * is authored configuration, unlike the runtime `ExecutionState` overlay
 * which never enters the document.
 */
export interface ContextDisplay {
  columns: ContextDisplayColumn[];
}

/**
 * Base shape shared by every flow node (and the runtime {@link FixedLayoutNode}).
 *
 * Named `FlowNodeBase` (not `Node`) to avoid colliding with the global DOM
 * `Node` type — autocomplete and import refactors get confused otherwise.
 */
export interface FlowNodeBase {
  id: string;
  type: string;
  title: string;
  status?: FlowNodeBaseStatus;
  subTitle?: string;
  description?: string;
  /**
   * Host-recognised id of the subflow this node opens (only meaningful for
   * `type: "subflow"` nodes). Structural navigation state — kept top-level so
   * the renderer never reads it out of `data`.
   */
  subflowId?: string;
  /**
   * rjsf form definition for this node's structured properties. The node's
   * appendix is rendered from this. Optional.
   */
  form?: NodeForm;
  /**
   * Declares which execution-context values this node's preview renders.
   * See {@link ContextDisplay}.
   */
  contextDisplay?: ContextDisplay;
  actions?: FlowNodeAction[];
}

/**
 * Flow node — a flat authoring node with no position. The editor derives
 * every node's geometry from the explicit `edges` via the layout engine
 * (ELK) on load; there is no nesting and no `children`. This is the only
 * node shape a host puts on the wire (see {@link FlowData}).
 */
export type FlowNode = FlowNodeBase;

/**
 * Positioned node used internally by the editor at runtime (the live store,
 * ELK output, and {@link DerivedFlowState}). Not part of the `FlowData`
 * authoring input — hosts never supply positions; the editor computes them.
 */
export interface FixedLayoutNode extends FlowNodeBase {
  position: { x: number; y: number };
  /**
   * React Flow requires every node to carry a `data` bag. This is an internal
   * runtime field only — the editor fills it with the render projection
   * ({@link NodeRenderData}); it is **not** part of the authoring wire shape
   * (the `FlowNode` contract has no `data`).
   */
  data: Record<string, unknown>;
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
