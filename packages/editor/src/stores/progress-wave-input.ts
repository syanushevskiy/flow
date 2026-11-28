import {
  MAX_TRACK_CLIP_SHARE,
  bodyTransitLength,
  resolveNodeRing,
  ringWaveLengths,
  routedLength,
  type RingExecution,
} from "com.db.tws.xsight.flow.components";
import {
  NODE_HEIGHT,
  type EdgeRoutingData,
  type LayoutDirection,
  type ProgressWaveEdge,
  type ProgressWaveNode,
  type WaveLengths,
  type WaveNodeLength,
} from "com.db.tws.xsight.flow.core";
import type { RingType } from "com.db.tws.xsight.flow.api";

/**
 * The parts of a store node the wave reads. Declared read-only and
 * structural so a valtio snapshot (deeply `readonly`) passes as-is.
 */
export interface WaveInputNode {
  readonly id: string;
  readonly type: string;
  readonly status?: string;
  /** Written by React Flow once the node has been painted and measured. */
  readonly measured?: { readonly height?: number };
}

/** The parts of a store edge the wave reads — see {@link WaveInputNode}. */
export interface WaveInputEdge {
  readonly id: string;
  readonly source: string;
  readonly target: string;
  readonly data?: Readonly<Record<string, unknown>>;
}

export interface ProgressWaveInputArgs {
  nodes: ReadonlyArray<WaveInputNode>;
  edges: ReadonlyArray<WaveInputEdge>;
  /** Live execution overlay, by node id (empty when no run is painted). */
  execution: Readonly<Record<string, RingExecution>>;
  /**
   * Edges the focused context traversed, or `null` when no context is
   * focused. Focus narrows the wave to that one context's journey.
   */
  traversedEdgeIds: ReadonlyArray<string> | null;
  direction: LayoutDirection;
  /** Global ring-type override from `uiPrefsState.ringType`. */
  globalRingType: RingType | null;
}

/** Everything `deriveProgressWave` needs, resolved from editor state. */
export interface ProgressWaveInput {
  nodes: ProgressWaveNode[];
  edges: ProgressWaveEdge[];
  lengths: WaveLengths;
}

/**
 * Rendered height of a node's body. React Flow writes `measured` onto the
 * node after its first paint; until then the layout default stands in.
 */
const bodyHeight = (node: WaveInputNode): number => node.measured?.height ?? NODE_HEIGHT;

/**
 * How much of an outgoing edge is hidden underneath its source node, in
 * px. The layout routes edges for a body of the default height; in a
 * vertical layout a taller body therefore covers the first stretch of
 * every edge leaving its bottom. The wave is drawn only on the visible
 * part, so only that part may count towards its travel time — otherwise
 * it would cross such an edge visibly slower than the rest.
 */
const hiddenLead = (source: WaveInputNode, direction: LayoutDirection): number =>
  direction === "vertical" ? Math.max(0, bodyHeight(source) - NODE_HEIGHT) : 0;

/** ELK routing written onto the edge by the last layout pass, if any. */
const edgeRouting = (edge: WaveInputEdge): EdgeRoutingData | undefined =>
  edge.data?.routing as EdgeRoutingData | undefined;

/**
 * Resolves editor state into the progress wave's inputs.
 *
 *  - **Which ring each node shows** comes from {@link resolveNodeRing} —
 *    the same decision the node components make, so the wave anchors on
 *    exactly the rings that are on screen: authored status nodes *and*
 *    nodes the live execution overlay is currently marking as running.
 *  - **Lengths** come from committed layout only — a node's measured
 *    height and an edge's ELK routing — never from live positions.
 *    Dragging a node therefore changes nothing here, and the wave does
 *    not restart on every pointer move.
 *
 * Pure function — no React, no stores.
 */
export function buildProgressWaveInput({
  nodes,
  edges,
  execution,
  traversedEdgeIds,
  direction,
  globalRingType,
}: ProgressWaveInputArgs): ProgressWaveInput {
  const nodeById = new Map(nodes.map((node) => [node.id, node]));
  const edgeById = new Map(edges.map((edge) => [edge.id, edge]));
  const rings = new Map(
    nodes.map((node) => [
      node.id,
      resolveNodeRing({ node, execution: execution[node.id], globalRingType }),
    ]),
  );
  const traversed = traversedEdgeIds && new Set(traversedEdgeIds);

  // Lengths are looked up on demand: the derivation asks only about the
  // nodes and edges the wave actually travels, usually a small part of
  // the flow — and about none at all while nothing is running.
  const nodeLength = (nodeId: string): WaveNodeLength | undefined => {
    const node = nodeById.get(nodeId);
    if (!node) return undefined;
    const ring = rings.get(nodeId);
    const height = bodyHeight(node);
    return ring
      ? ringWaveLengths(height, ring.type, direction)
      : { transit: bodyTransitLength(height, direction) };
  };

  const edgeLength = (edgeId: string): number | undefined => {
    const edge = edgeById.get(edgeId);
    const routing = edge && edgeRouting(edge);
    if (!edge || !routing) return undefined;
    const source = nodeById.get(edge.source);
    const routed = routedLength(routing);
    // Held to the limit the streak itself clips by, so the two always agree
    // — and a very tall node on a short edge cannot subtract the edge away.
    const hidden = Math.min(
      source ? hiddenLead(source, direction) : 0,
      routed * MAX_TRACK_CLIP_SHARE,
    );
    return routed - hidden;
  };

  return {
    nodes: nodes.map((node) => ({ id: node.id, ring: rings.get(node.id)?.status })),
    edges: edges
      .filter((edge) => !traversed || traversed.has(edge.id))
      .map(({ id, source, target }) => ({ id, source, target })),
    lengths: { node: nodeLength, edge: edgeLength },
  };
}
