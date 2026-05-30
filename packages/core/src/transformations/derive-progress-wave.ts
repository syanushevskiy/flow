/**
 * Derives the animated "progress wave" — head-of-comet timing per
 * segment — from the current flow graph and each node's status. The
 * derivation is **purely visual**: it never modifies semantic node
 * status. A node typed `"regular"` stays regular in the rendering;
 * we only compute *where the comet should be at each tick*, never
 * *what status to mark a node*.
 *
 * Algorithm:
 *   1. Find every node whose status is `"running"` — call these
 *      *anchors*. Each anchor seeds one wave path.
 *   2. For each anchor, walk backward via a reverse-adjacency map,
 *      *preferring a ring-bearing predecessor at every step* so the
 *      comet stays on the chain of visible status rings. Stop at a
 *      node with no predecessors (a source) or once a node would be
 *      revisited (cycle guard).
 *   3. The traced segments form an alternating sequence:
 *      `edge, ring-bearing-node, edge, …, edge, anchor`. The source
 *      node itself is NOT a slot (it has no ring); its outgoing edge
 *      *is*.
 *   4. Assign each segment slot `i` the timing `{ offset: i/N,
 *      segment: 1/N, cycle: baseCycle }` where `N` is total segments.
 *      The comet head lands on the anchor's ring at cycle wrap.
 *
 * Performance escape ({@link DeriveOptions.maxAnimatedPaths}): when
 * the anchor count exceeds the threshold (stress-test scale), the
 * function returns empty maps — the canvas keeps the static rings
 * and edges, just no comet.
 *
 * Pure function. No React, no stores, no status mutations. The
 * editor wraps it in `useProgressWave` with `useMemo` keyed on
 * `(nodes, edges)`.
 */

import type { RingWaveData } from "com.db.tws.xsight.flow.api";

export interface ProgressWaveNode {
  id: string;
  /** Top-level `status` — preferred signal. */
  status?: string;
  /** Registry type (e.g. `"success"`, `"running-inset"`). Used to infer ring presence when `status` is absent. */
  type?: string;
  data?: { status?: unknown } | Record<string, unknown>;
}

export interface ProgressWaveEdge {
  id: string;
  source: string;
  target: string;
}

export interface ProgressWave {
  /**
   * Timing for each ring-bearing node on a wave path. Empty when no
   * running anchors exist *or* when the path count exceeded
   * `maxAnimatedPaths`. Renderer ignores nodes absent from this map —
   * they keep their baseline visuals untouched.
   */
  nodeWave: ReadonlyMap<string, RingWaveData>;
  /**
   * Timing for each edge on a wave path. Same emptiness rule as
   * `nodeWave`.
   */
  edgeWave: ReadonlyMap<string, RingWaveData>;
}

export interface DeriveOptions {
  /** Total cycle duration in seconds. Defaults to 6. */
  baseCycle?: number;
  /**
   * When the number of running anchors exceeds this value the wave
   * maps come back empty — comet animations cost more than they buy
   * at large scale. Defaults to 12.
   */
  maxAnimatedPaths?: number;
}

const DEFAULT_BASE_CYCLE = 6;
const DEFAULT_MAX_ANIMATED_PATHS = 12;
const RING_STATUS_RE = /^(success|running|failed|completed)$/;
/**
 * **Deliberate cross-package coupling.** This regex names the
 * registry keys defined in `packages/components/src/components/flow-nodes`
 * (`SuccessNode`, `RunningNode`, `FailedNode`, plus their `*-inset`
 * variants). It lets `deriveProgressWave` infer ring-bearing nodes
 * from `node.type` alone when an example omits `node.status` — common
 * in the existing example data. The alternative (require every
 * ring-bearing example node to carry an explicit `status`) was
 * rejected as migration churn for negligible isolation gain. Keep
 * this regex in sync with `nodeTypes` in
 * `packages/components/src/components/flow-nodes/index.ts`.
 */
const RING_TYPE_RE = /^(success|running|failed)(-inset)?$/;

export const EMPTY_PROGRESS_WAVE: ProgressWave = Object.freeze({
  nodeWave: new Map<string, RingWaveData>(),
  edgeWave: new Map<string, RingWaveData>(),
});

/** Reads the node's semantic status — first top-level, then `data.status`. */
function readStatus(node: ProgressWaveNode): string | undefined {
  if (typeof node.status === "string") return node.status;
  const fromData = (node.data as Record<string, unknown> | undefined)?.status;
  return typeof fromData === "string" ? fromData : undefined;
}

/**
 * Whether a node renders a status ring. A ring exists when the node
 * either advertises a ring-bearing `status` value or carries a
 * ring-bearing registry `type` (e.g. `SuccessNode`, `RunningInsetNode`).
 * The latter covers the common case where an example uses `type:
 * "success"` without explicit `status` — the renderer still draws a
 * ring, so the comet should still pass through it.
 */
function isRingBearing(node: ProgressWaveNode): boolean {
  const s = readStatus(node);
  if (s && RING_STATUS_RE.test(s)) return true;
  if (typeof node.type === "string" && RING_TYPE_RE.test(node.type)) return true;
  return false;
}

/** First predecessor per node, derived once from the edge list. */
type Predecessors = ReadonlyMap<string, ReadonlyArray<{ edgeId: string; sourceId: string }>>;

function buildPredecessors(edges: ReadonlyArray<ProgressWaveEdge>): Predecessors {
  const out = new Map<string, Array<{ edgeId: string; sourceId: string }>>();
  for (const e of edges) {
    const list = out.get(e.target);
    const entry = { edgeId: e.id, sourceId: e.source };
    if (list) list.push(entry);
    else out.set(e.target, [entry]);
  }
  return out;
}

/**
 * Walks backward from `anchorId` preferring ring-bearing predecessors
 * so the traced path stays on the visible ring chain. The anchor is
 * always emitted as the final node slot; intermediate nodes appear
 * only if they're ring-bearing — regular / initiation / ending nodes
 * on the route are skipped from the slot sequence (the edges either
 * side of them still appear, so the comet "flies past" the unringed
 * node in one continuous animation).
 *
 * Returns `(nodes, edges)` in source-to-anchor order.
 */
function tracePath(
  anchorId: string,
  predecessors: Predecessors,
  byId: ReadonlyMap<string, ProgressWaveNode>,
): { nodes: string[]; edges: string[] } {
  const ringNodes: string[] = [anchorId];
  const pathEdges: string[] = [];
  const visited = new Set<string>([anchorId]);
  let cursor = anchorId;
  while (true) {
    const preds = predecessors.get(cursor);
    if (!preds || preds.length === 0) break;
    // Prefer the first predecessor whose source is ring-bearing; fall
    // back to the first predecessor of any kind. Deterministic — the
    // edge list order is the tiebreaker, mirroring the old SMIL
    // choreography.
    const preferred =
      preds.find((p) => {
        const node = byId.get(p.sourceId);
        return node ? isRingBearing(node) : false;
      }) ?? preds[0];
    if (visited.has(preferred.sourceId)) break;
    pathEdges.unshift(preferred.edgeId);
    const srcNode = byId.get(preferred.sourceId);
    if (srcNode && isRingBearing(srcNode)) {
      ringNodes.unshift(preferred.sourceId);
    }
    visited.add(preferred.sourceId);
    cursor = preferred.sourceId;
  }
  return { nodes: ringNodes, edges: pathEdges };
}

/** Build a `RingWaveData` for slot `i` of `slotCount`. */
function timingFor(slotIndex: number, slotCount: number, baseCycle: number): RingWaveData {
  return {
    offset: slotIndex / slotCount,
    segment: 1 / slotCount,
    cycle: baseCycle,
  };
}

/**
 * Compute the canvas-wide {@link ProgressWave}. See module docstring
 * for algorithm + stress-test escape behaviour.
 */
export function deriveProgressWave(
  nodes: ReadonlyArray<ProgressWaveNode>,
  edges: ReadonlyArray<ProgressWaveEdge>,
  options: DeriveOptions = {},
): ProgressWave {
  const baseCycle = options.baseCycle ?? DEFAULT_BASE_CYCLE;
  const maxAnimatedPaths = options.maxAnimatedPaths ?? DEFAULT_MAX_ANIMATED_PATHS;

  const anchors = nodes.filter((n) => readStatus(n) === "running");
  if (anchors.length === 0) return EMPTY_PROGRESS_WAVE;

  const predecessors = buildPredecessors(edges);
  const byId = new Map(nodes.map((n) => [n.id, n] as const));
  const paths = anchors.map((a) => tracePath(a.id, predecessors, byId));

  // Static-fallback: too many paths to animate cheaply. Keep the
  // static rings + edge dashes; skip every comet.
  if (paths.length > maxAnimatedPaths) return EMPTY_PROGRESS_WAVE;

  const nodeWave = new Map<string, RingWaveData>();
  const edgeWave = new Map<string, RingWaveData>();

  for (const path of paths) {
    if (path.nodes.length === 0) continue;
    // Single-anchor case (no incoming edges): the lone slot 0 IS the
    // anchor's ring. Handled separately so the main loop below stays
    // a clean alternation.
    if (path.edges.length === 0) {
      nodeWave.set(path.nodes[0], timingFor(0, 1, baseCycle));
      continue;
    }
    // The slot layout depends on whether the source node was
    // ring-bearing or not:
    //
    //  - Non-ring source: `nodes.length === edges.length`. Layout is
    //    `edge → ring-node → edge → … → edge → anchor-ring`. First
    //    slot is the source's outgoing edge.
    //  - Ring-bearing source: `nodes.length === edges.length + 1`.
    //    Layout is `ring-node → edge → ring-node → … → anchor-ring`.
    //    First slot is the source's ring.
    //
    // Both produce a continuous comet flight; the only difference is
    // which parity puts edges vs. nodes on a given slot index.
    const sourceIsRing = path.nodes.length > path.edges.length;
    const slotCount = path.nodes.length + path.edges.length;
    for (let i = 0; i < slotCount; i++) {
      const timing = timingFor(i, slotCount, baseCycle);
      const isNodeSlot = sourceIsRing ? i % 2 === 0 : i % 2 === 1;
      if (isNodeSlot) {
        nodeWave.set(path.nodes[sourceIsRing ? i / 2 : (i - 1) / 2], timing);
      } else {
        edgeWave.set(path.edges[sourceIsRing ? (i - 1) / 2 : i / 2], timing);
      }
    }
  }

  return { nodeWave, edgeWave };
}
