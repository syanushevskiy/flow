import type { HierarchyNode, FlowNode, FlowEdge, Viewport } from "com.db.tws.xsight.flow.core";

/**
 * Data payload for sending flow state to the editor.
 * - `nodes` is always required (the hierarchy tree).
 * - `flatNodes` is optional: when provided, positioned nodes are used directly (skips hierarchy derivation).
 * - `edges` is optional: when provided, overrides edges derived from parent→child relationships.
 * - `viewport` is optional: when provided, overrides the auto-fit viewport computation.
 */
export interface FlowData {
  nodes: HierarchyNode[];
  flatNodes?: FlowNode[];
  edges?: FlowEdge[];
  viewport?: Viewport;
}
