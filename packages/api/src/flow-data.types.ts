import type { FlowEdge, FlowMode, FlowNode, Viewport } from "./flow-node.types";

/**
 * Payload sent from the host to the editor describing a flow.
 *
 * A flow is a flat graph: a list of `nodes` and the `edges` between them.
 * The editor derives every node's position from those edges via its layout
 * engine (ELK) on load — hosts never supply coordinates, and there is no
 * nesting. `viewport` is an optional camera override (defaults to an
 * auto-fit view).
 *
 * `mode` is an optional operating mode (`"read"`, `"edit"`, or `"submit"`)
 * that controls which action buttons the editor and its nodes render.
 * When unset, the editor falls back to its current mode.
 */
export interface FlowData {
  nodes: FlowNode[];
  edges: FlowEdge[];
  viewport?: Viewport;
  mode?: FlowMode;
}
