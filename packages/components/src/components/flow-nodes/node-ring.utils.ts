/**
 * Ring-aware layout helpers — one source of truth for the geometry a
 * status ring imposes on a node, consumed by both the renderer
 * (`useBaseNode` → React Flow handle offset) and the layout pipeline
 * (`computeRingBounds` → ELK bbox inflation + body offset + port math).
 *
 * The contract for an *outer* ring node: the ring renders `RING_GAP`
 * outside the body on every side, the React Flow handle is pushed the
 * same `RING_GAP` outside, and ELK gets a bbox inflated by `2 * RING_GAP`
 * with the body placed at `(RING_GAP, RING_GAP)` so the ring sits inside
 * the bbox. Inset rings sit *inside* the body — no inflation, no offset.
 *
 * Ring style is global — `FlowConfig.ringType` / `uiPrefsState.ringType`
 * — not a per-type default. See {@link resolveNodeRingType}.
 */

import type {
  NodeExecution,
  NodeStatusCount,
  RingStatus,
  RingType,
} from "com.db.tws.xsight.flow.api";
import { RING_GAP } from "./ring-geometry.utils";

/**
 * Node `type` strings that render a status ring, and the ring each one
 * renders. A `Map`, not an object literal: `type` is host data, and
 * `"constructor"` must not resolve to `Object.prototype.constructor`.
 */
const RING_STATUS_BY_TYPE: ReadonlyMap<string, RingStatus> = new Map([
  ["running", "running"],
  ["failed", "failed"],
  ["success", "success"],
  ["running-inset", "running"],
  ["failed-inset", "failed"],
  ["success-inset", "success"],
]);

/** The one node type whose ring comes from its own `status` rather than its type. */
const SUBFLOW_TYPE = "subflow";

/** Narrows a free-form status string to a canonical {@link RingStatus}. */
export function asRingStatus(status: string | undefined | null): RingStatus | null {
  return status === "success" || status === "running" || status === "failed" ? status : null;
}

/**
 * Worst-of ring status for a multi-context node: `failed > running >
 * success`, considering only entries with a positive count. The precedence
 * is total by construction — a status outside the canonical three never
 * drives the ring (the segmented chip carries it instead), so a node whose
 * contexts are all e.g. `"skipped"` gets no ring. Returns `null` when
 * nothing canonical is present.
 */
export function dominantStatus(counts: readonly NodeStatusCount[] | undefined): RingStatus | null {
  if (!counts || counts.length === 0) return null;
  const present = new Set(counts.filter((entry) => entry.count > 0).map((entry) => entry.status));
  if (present.has("failed")) return "failed";
  if (present.has("running")) return "running";
  if (present.has("success")) return "success";
  return null;
}

/**
 * Effective ring type for a node `type`. Returns `null` when the node
 * has no ring at all, otherwise the global override or `"outer"` as the
 * default.
 */
export function resolveNodeRingType(
  nodeType: string,
  globalRingType: RingType | null = null,
): RingType | null {
  return RING_STATUS_BY_TYPE.has(nodeType) ? (globalRingType ?? "outer") : null;
}

/**
 * The part of a node's execution slice that decides its ring. Read-only
 * and structural, so both a `NodeExecution` and a store snapshot of one
 * (deeply `readonly`) pass as-is.
 */
export interface RingExecution {
  readonly status?: NodeExecution["status"];
  readonly counts?: ReadonlyArray<NodeStatusCount>;
}

/**
 * Ring the execution overlay gives a node: the focused context's single
 * status, else worst-of the aggregate counts. `null` when the node has no
 * execution slice or nothing in it is a ring status.
 */
export const executionRingStatus = (execution: RingExecution | undefined): RingStatus | null =>
  execution ? (asRingStatus(execution.status) ?? dominantStatus(execution.counts)) : null;

/** The status ring a node actually renders. */
export interface NodeRing {
  status: RingStatus;
  type: RingType;
}

export interface ResolveNodeRingArgs {
  /** The node as the document describes it. */
  node: { readonly type: string; readonly status?: string };
  /** The node's live execution slice, when an execution overlay is active. */
  execution?: RingExecution;
  /** Global ring-type override from `uiPrefsState.ringType` / `FlowConfig.ringType`. */
  globalRingType?: RingType | null;
}

/**
 * The ring a node renders, or `null` when it renders none — the same
 * decision the node components make, as one pure function, so anything
 * that reasons about rings without rendering them (the progress wave)
 * cannot drift from what is on screen:
 *
 *  - a status node type (`success`, `running-inset`, …) always shows its
 *    own status, in the global ring style;
 *  - a `subflow` node shows its `status` when that is a ring status, and
 *    nothing else — `SubflowNode` does not paint the execution overlay;
 *  - any other node shows a ring only while the execution overlay gives
 *    it one — the focused context's status, else worst-of the aggregate
 *    counts — and that ring is always inset (it must not change layout).
 *
 * `node-ring.utils.test.ts` renders every registered node type and holds
 * this function to what actually appears.
 */
export function resolveNodeRing({
  node,
  execution,
  globalRingType = null,
}: ResolveNodeRingArgs): NodeRing | null {
  const isSubflow = node.type === SUBFLOW_TYPE;
  const authored = isSubflow
    ? asRingStatus(node.status)
    : (RING_STATUS_BY_TYPE.get(node.type) ?? null);
  if (authored) return { status: authored, type: globalRingType ?? "outer" };
  const live = isSubflow ? null : executionRingStatus(execution);
  return live ? { status: live, type: "inset" } : null;
}

export interface NodeRingGeometry {
  /** Pixels React Flow shifts the handle outside the body. */
  handleOffset: number;
  /** Pixels the renderer offsets the body inside the inflated ELK bbox. */
  bodyOffset: { x: number; y: number };
  /** Pixels added to each ELK bbox dimension (width and height). */
  bboxInflation: number;
}

const NO_RING_GEOMETRY: NodeRingGeometry = {
  handleOffset: 0,
  bodyOffset: { x: 0, y: 0 },
  bboxInflation: 0,
};
const OUTER_RING_GEOMETRY: NodeRingGeometry = {
  handleOffset: RING_GAP,
  bodyOffset: { x: RING_GAP, y: RING_GAP },
  bboxInflation: RING_GAP * 2,
};

/**
 * Single source of truth for the geometry a status ring imposes on a
 * node. All three of {handle position, bbox size, body placement inside
 * bbox} must agree, so they live here and are read together. Pass the
 * already-resolved ring type — call {@link resolveNodeRingType} first
 * if you only have a node `type` string.
 */
export function getNodeRingGeometry(resolvedRingType: RingType | null): NodeRingGeometry {
  return resolvedRingType === "outer" ? OUTER_RING_GEOMETRY : NO_RING_GEOMETRY;
}

/**
 * Convenience: the handle offset alone for a node `type`, applying the
 * global ring-type override. Matches `useBaseNode`'s `handleOffset`.
 */
export function resolveNodeHandleOffset(
  nodeType: string,
  globalRingType: RingType | null = null,
): number {
  return getNodeRingGeometry(resolveNodeRingType(nodeType, globalRingType)).handleOffset;
}

export interface RingBoundsArgs {
  nodes: ReadonlyArray<{ id: string; type: string }>;
  /** Global ring-type override from `uiPrefsState.ringType` / `FlowConfig.ringType`. */
  globalRingType?: RingType | null;
}

export interface RingBounds {
  widthOverrides: Map<string, number>;
  heightOverrides: Map<string, number>;
  bodyOffsets: Map<string, { x: number; y: number }>;
}

/**
 * Per-node ELK bbox inflation + body offsets that align the layout
 * bounds with the outer status ring perimeter. Only outer-ring nodes
 * appear in the returned maps; inset/no-ring nodes are absent and ELK
 * keeps their base bbox.
 */
export function computeRingBounds({ nodes, globalRingType = null }: RingBoundsArgs): RingBounds {
  const ringNodes = nodes
    .map((n) => ({
      id: n.id,
      geometry: getNodeRingGeometry(resolveNodeRingType(n.type, globalRingType)),
    }))
    .filter(({ geometry }) => geometry.bboxInflation > 0);

  return {
    widthOverrides: new Map(ringNodes.map(({ id, geometry }) => [id, geometry.bboxInflation])),
    heightOverrides: new Map(ringNodes.map(({ id, geometry }) => [id, geometry.bboxInflation])),
    bodyOffsets: new Map(ringNodes.map(({ id, geometry }) => [id, geometry.bodyOffset])),
  };
}
