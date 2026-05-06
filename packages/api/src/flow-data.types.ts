import type {
  FlowEdge,
  FlowMode,
  FixedLayoutNode,
  HierarchyNode,
  Viewport,
} from "com.db.tws.xsight.flow.core";

/**
 * Payload sent from the host to the editor describing a flow.
 *
 * Two shapes exist, discriminated by `kind`:
 *
 * - `"hierarchy"` — authoring shape. The host provides a logical tree;
 *   the editor derives node positions, parent→child edges, and an
 *   auto-fit viewport. Use this when the host does not care about
 *   exact coordinates.
 *
 * - `"layout"` — exact shape. The host provides positioned nodes and
 *   explicit edges. Use this to restore a previously saved flow or
 *   to render a diagram with precise layout control.
 *
 * In both shapes `edges` and `viewport` are optional overrides. In
 * `hierarchy` they replace the derived values; in `layout` they
 * default to an empty edge list and the identity viewport.
 *
 * `mode` is an optional operating mode (`"read"`, `"edit"`, or `"submit"`)
 * that controls which action buttons the editor and its nodes render.
 * When unset, the editor falls back to its current mode.
 */
export type FlowData = HierarchyFlowData | LayoutFlowData;

/** Authoring shape — editor derives positions, edges, and viewport. */
export interface HierarchyFlowData {
  kind: "hierarchy";
  nodes: HierarchyNode[];
  edges?: FlowEdge[];
  viewport?: Viewport;
  mode?: FlowMode;
}

/** Exact shape — positioned nodes and explicit edges. */
export interface LayoutFlowData {
  kind: "layout";
  nodes: FixedLayoutNode[];
  edges?: FlowEdge[];
  viewport?: Viewport;
  mode?: FlowMode;
}
