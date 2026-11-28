/**
 * Derives the animated "progress wave" — when the travelling swell is on
 * each ring and edge — from the flow graph and the status ring each node
 * shows. The derivation is **purely visual**: it never modifies semantic
 * node status. We only compute *where the wave is at each moment*, never
 * *what status to mark a node*.
 *
 * The model is one wavefront per cycle:
 *
 *   1. Every node whose ring is `"running"` is an *anchor*. The wave
 *      reaches each anchor along one route, traced backward to a source.
 *   2. Tracing prefers a ring-bearing predecessor at every step so the
 *      wave stays on the chain of visible status rings. It stops at a
 *      node with no predecessors (a source) or where it would loop back
 *      on itself. A node is routed once, so anchors that share an
 *      upstream stretch share one route along it.
 *   3. At `t = 0` a wavefront leaves every source and moves at ONE
 *      constant speed. Every node on a route therefore has one arrival
 *      time, and the wave visibly *forks* where routes part.
 *   4. A running anchor's ring keeps a swell circling it. Its lap is an
 *      exact fraction of the cycle, phased so the circling swell passes
 *      the ring's entry point at the very moment the wavefront lands —
 *      the arriving wave flows into the loop instead of vanishing. When
 *      the route carries on to another anchor, that circling swell *is*
 *      the wave crossing the ring, at the ring's pace.
 *   5. The cycle lasts until the wavefront has landed on its last anchor,
 *      plus a short rest; then the next wavefront leaves. There is only
 *      ever one wavefront on a route.
 *
 * Distances come from {@link DeriveOptions.lengths}. They only shape how
 * *even* the speed looks: the timing is continuous by construction, so a
 * missing or approximate length can never open a gap in the wave.
 *
 * Performance escape ({@link DeriveOptions.maxAnimatedPaths}): past the
 * threshold (stress-test scale) the function returns
 * {@link SATURATED_PROGRESS_WAVE} — static rings and edges, no wave.
 *
 * Pure function. No React, no stores, no status mutations.
 */

import type { RingStatus, WaveTiming } from "com.db.tws.xsight.flow.api";
import { DEFAULT_WAVE_SPEED } from "../constants/wave";

export interface ProgressWaveNode {
  id: string;
  /**
   * The status ring this node shows on screen, if any. The caller
   * resolves it — the derivation does not guess it from node types or
   * statuses, so it can never disagree with what is rendered.
   */
  ring?: RingStatus;
}

export interface ProgressWaveEdge {
  id: string;
  source: string;
  target: string;
}

export interface ProgressWave {
  /**
   * Timing for each ring-bearing node on a wave route. Empty when no
   * running anchors exist *or* when their number exceeded
   * `maxAnimatedPaths`. Renderer ignores nodes absent from this map —
   * they keep their baseline visuals untouched.
   */
  nodeWave: ReadonlyMap<string, WaveTiming>;
  /** Timing for each edge on a wave route. Same emptiness rule as `nodeWave`. */
  edgeWave: ReadonlyMap<string, WaveTiming>;
  /**
   * `true` when there were more running anchors than
   * `maxAnimatedPaths`: the canvas is too busy to animate cheaply, so
   * the animations that run all the time are to be held still. The
   * renderers do not read this themselves — whoever owns the canvas
   * passes it on as `FlowRenderPrefs.animationPaused` (see `components`).
   */
  saturated: boolean;
}

/** Pixel distances the wave covers on one node. */
export interface WaveNodeLength {
  /**
   * Entry → exit: along the ring for a ring-bearing node, straight
   * through the body for a node without one.
   */
  transit: number;
  /**
   * One full lap of the ring — the loop a running anchor shows. Only a
   * ring-bearing node has one; leave it out for a node that draws none.
   */
  lap?: number;
}

/**
 * Measured path lengths, in pixels. Lookups rather than tables: the
 * derivation asks only about the nodes and edges the wave actually
 * travels, so a caller pays nothing for the rest of the graph. Anything
 * a lookup does not know (returns `undefined`) uses a default.
 */
export interface WaveLengths {
  node?: (nodeId: string) => WaveNodeLength | undefined;
  edge?: (edgeId: string) => number | undefined;
}

export interface DeriveOptions {
  /** Wavefront speed in px/s. Defaults to {@link DEFAULT_WAVE_SPEED}. */
  speed?: number;
  /** Shortest cycle, in seconds. Defaults to 4. */
  minCycle?: number;
  /**
   * Longest time, in seconds, the wavefront may spend on the open road —
   * edges and the rings it merely crosses — on its way to the farthest
   * anchor. A longer trip raises the speed instead of the duration, so a
   * deep flow never crawls. Running rings passed on the way are crossed
   * at their own lap pace, on top of this. Defaults to 8.
   */
  maxTravel?: number;
  /**
   * Quiet time, in seconds, between the wavefront landing on its last
   * anchor and the next one leaving — at least this long. Defaults to 1.
   */
  rest?: number;
  /**
   * When the number of running anchors exceeds this value the wave
   * comes back saturated — animations cost more than they buy at large
   * scale. Defaults to 12.
   */
  maxAnimatedPaths?: number;
  /** Pixel lengths of the segments the wave travels. */
  lengths?: WaveLengths;
}

const DEFAULT_MIN_CYCLE = 4;
const DEFAULT_MAX_TRAVEL = 8;
const DEFAULT_REST = 1;
const DEFAULT_MAX_ANIMATED_PATHS = 12;
/** Stand-ins for a segment nobody measured — a typical node and edge. */
const DEFAULT_NODE_LENGTH = { transit: 340, lap: 680 } as const;
const DEFAULT_EDGE_LENGTH = 140;

const NO_TIMING: ReadonlyMap<string, WaveTiming> = new Map();

export const EMPTY_PROGRESS_WAVE: ProgressWave = Object.freeze({
  nodeWave: NO_TIMING,
  edgeWave: NO_TIMING,
  saturated: false,
});

/** Too many running anchors to animate — see {@link ProgressWave.saturated}. */
export const SATURATED_PROGRESS_WAVE: ProgressWave = Object.freeze({
  nodeWave: NO_TIMING,
  edgeWave: NO_TIMING,
  saturated: true,
});

const sameTimings = (
  a: ReadonlyMap<string, WaveTiming>,
  b: ReadonlyMap<string, WaveTiming>,
): boolean =>
  a.size === b.size &&
  [...a].every(([id, timing]) => {
    const other = b.get(id);
    return (
      other !== undefined &&
      other.start === timing.start &&
      other.duration === timing.duration &&
      other.cycle === timing.cycle
    );
  });

/**
 * `true` when two waves put the same timing on the same rings and edges.
 * Lets a caller keep handing out one object while nothing changed, so
 * consumers of the wave do not re-render for an identical result.
 */
export const isSameProgressWave = (a: ProgressWave, b: ProgressWave): boolean =>
  a === b ||
  (a.saturated === b.saturated &&
    sameTimings(a.nodeWave, b.nodeWave) &&
    sameTimings(a.edgeWave, b.edgeWave));

/** How the wave reaches a node: along `edgeId`, out of `sourceId`. */
interface Approach {
  edgeId: string;
  sourceId: string;
}

/**
 * For every node on a wave route: how the wave gets there, or `null` for
 * the node its route starts at.
 */
type Routes = ReadonlyMap<string, Approach | null>;

/** Incoming edges per node, in edge-list order. */
function incomingEdges(
  edges: ReadonlyArray<ProgressWaveEdge>,
): ReadonlyMap<string, ReadonlyArray<Approach>> {
  const incoming = new Map<string, Approach[]>();
  for (const edge of edges) {
    const approach = { edgeId: edge.id, sourceId: edge.source };
    const list = incoming.get(edge.target);
    if (list) list.push(approach);
    else incoming.set(edge.target, [approach]);
  }
  return incoming;
}

/**
 * Walks backward from every anchor, preferring ring-bearing predecessors
 * so the route stays on the visible ring chain; the edge-list order
 * breaks ties, so the routes are deterministic. A walk stops at a node
 * that is already routed (it joins that route), at a source, or where it
 * would loop back on itself.
 */
function traceRoutes(
  anchorIds: ReadonlyArray<string>,
  incoming: ReadonlyMap<string, ReadonlyArray<Approach>>,
  ringOf: ReadonlyMap<string, RingStatus | undefined>,
): Routes {
  const routes = new Map<string, Approach | null>();
  for (const anchorId of anchorIds) {
    const walked = new Set<string>();
    let cursor = anchorId;
    while (!routes.has(cursor)) {
      walked.add(cursor);
      const candidates = incoming.get(cursor) ?? [];
      const next = candidates.find((c) => ringOf.get(c.sourceId)) ?? candidates[0];
      // No way in, or the only way in leads back onto this walk: start here.
      const approach = next && !walked.has(next.sourceId) ? next : null;
      routes.set(cursor, approach);
      if (!approach) break;
      cursor = approach.sourceId;
    }
  }
  return routes;
}

/** The nodes of the route into `nodeId`, source first. */
function routeTo(nodeId: string, routes: Routes): string[] {
  const path = [nodeId];
  for (let via = routes.get(nodeId); via; via = routes.get(via.sourceId)) {
    path.unshift(via.sourceId);
  }
  return path;
}

/** A usable positive number — else the fallback. Guards lengths and options alike. */
const positiveOr = (value: number | undefined, fallback: number): number =>
  value !== undefined && Number.isFinite(value) && value > 0 ? value : fallback;

/** A usable number that may be zero — else the fallback. */
const nonNegativeOr = (value: number | undefined, fallback: number): number =>
  value !== undefined && Number.isFinite(value) && value >= 0 ? value : fallback;

/** Milliseconds are plenty; rounding keeps equal timings *equal*. */
const round = (seconds: number): number => Math.round(seconds * 1000) / 1000;

/** Float noise allowed before "exactly three laps" is read as "a little over three". */
const WHOLE_LAP_SLACK = 1e-9;

/** Remembers a lookup's answers, so each id is asked about only once. */
function once<T>(lookup: (id: string) => T): (id: string) => T {
  const known = new Map<string, T>();
  return (id) => {
    if (!known.has(id)) known.set(id, lookup(id));
    return known.get(id) as T;
  };
}

/**
 * Compute the canvas-wide {@link ProgressWave}. See the module docstring
 * for the model and the stress-test escape.
 */
export function deriveProgressWave(
  nodes: ReadonlyArray<ProgressWaveNode>,
  edges: ReadonlyArray<ProgressWaveEdge>,
  options: DeriveOptions = {},
): ProgressWave {
  const anchorIds = nodes.filter((node) => node.ring === "running").map((node) => node.id);
  if (anchorIds.length === 0) return EMPTY_PROGRESS_WAVE;
  // Static fallback: too many routes to animate cheaply.
  const maxAnimatedPaths = options.maxAnimatedPaths ?? DEFAULT_MAX_ANIMATED_PATHS;
  if (anchorIds.length > maxAnimatedPaths) return SATURATED_PROGRESS_WAVE;

  const baseSpeed = positiveOr(options.speed, DEFAULT_WAVE_SPEED);
  const maxTravel = positiveOr(options.maxTravel, DEFAULT_MAX_TRAVEL);
  const minCycle = nonNegativeOr(options.minCycle, DEFAULT_MIN_CYCLE);
  const rest = nonNegativeOr(options.rest, DEFAULT_REST);
  const { lengths = {} } = options;

  const ringOf = new Map(nodes.map((node) => [node.id, node.ring] as const));
  const routes = traceRoutes(anchorIds, incomingEdges(edges), ringOf);

  const isRunning = (nodeId: string): boolean => ringOf.get(nodeId) === "running";
  // Every length is asked for once, however often the passes below need it.
  const edgeLength = once((edgeId) => positiveOr(lengths.edge?.(edgeId), DEFAULT_EDGE_LENGTH));
  const nodeLength = once((nodeId): Required<WaveNodeLength> => {
    const measured = lengths.node?.(nodeId);
    return {
      transit: positiveOr(measured?.transit, DEFAULT_NODE_LENGTH.transit),
      lap: positiveOr(measured?.lap, DEFAULT_NODE_LENGTH.lap),
    };
  });
  const lapLength = (nodeId: string): number => nodeLength(nodeId).lap;
  /**
   * Pixels the wave covers getting *through* a node, entry to exit. A
   * ring-less node its route starts at is where the wave is born: it
   * begins on the outgoing edge, so that node's body costs nothing.
   */
  const transitLength = (nodeId: string): number =>
    routes.get(nodeId) === null && !ringOf.get(nodeId) ? 0 : nodeLength(nodeId).transit;

  /**
   * For every node on a route: the sum of `through` (each node passed)
   * and `along` (each edge travelled) from the route's start to that
   * node's entry. One value per node — routes that share a stretch share
   * its numbers.
   */
  const totalsToEntry = (
    through: (nodeId: string) => number,
    along: (edgeId: string) => number,
  ): Map<string, number> => {
    const totals = new Map<string, number>();
    for (const nodeId of anchorIds.flatMap((anchorId) => routeTo(anchorId, routes))) {
      if (totals.has(nodeId)) continue;
      const via = routes.get(nodeId);
      totals.set(
        nodeId,
        via ? totals.get(via.sourceId)! + through(via.sourceId) + along(via.edgeId) : 0,
      );
    }
    return totals;
  };

  const farthest = (totals: ReadonlyMap<string, number>): number =>
    Math.max(...anchorIds.map((anchorId) => totals.get(anchorId)!));

  // One open-road speed for the whole canvas, set by the farthest anchor,
  // so every wavefront moves alike.
  const speed = Math.max(baseSpeed, farthest(totalsToEntry(transitLength, edgeLength)) / maxTravel);
  const edgeTime = (edgeId: string): number => round(edgeLength(edgeId) / speed);

  /**
   * One lap of a running ring at its natural pace. The pace is the *base*
   * speed on purpose — on a deep flow the wavefront is sped up to arrive
   * in time, but a ring spinning that fast would only flicker.
   */
  const naturalLap = (nodeId: string): number => lapLength(nodeId) / baseSpeed;
  /**
   * Seconds the wavefront needs to get through a node, given how long a
   * running ring takes to lap. A running ring is crossed by its own
   * circling swell, so the crossing takes that swell's time rather than
   * the open-road time.
   */
  const crossTimeAt =
    (lap: (nodeId: string) => number) =>
    (nodeId: string): number =>
      round(
        isRunning(nodeId)
          ? (transitLength(nodeId) / lapLength(nodeId)) * lap(nodeId)
          : transitLength(nodeId) / speed,
      );

  // One cycle for the whole canvas: long enough for the wavefront to land
  // on its last anchor with every running ring on the way at its natural
  // pace, plus the rest. Then they all leave together again.
  const cycle = round(
    Math.max(minCycle, farthest(totalsToEntry(crossTimeAt(naturalLap), edgeTime)) + rest),
  );

  /** Running rings the wave carries on *through*, to an anchor further on. */
  const passedThrough = new Set(
    [...routes.values()].flatMap((via) => (via && isRunning(via.sourceId) ? [via.sourceId] : [])),
  );
  /**
   * One lap of a running ring: a whole fraction of the cycle. The nearest
   * one to its natural pace — except on a ring the wave passes through,
   * which takes the next *faster* one: the wave behind it must never be
   * held up longer than the cycle was sized for.
   */
  const lapTime = (nodeId: string): number => {
    const laps = cycle / naturalLap(nodeId);
    const whole = passedThrough.has(nodeId) ? Math.ceil(laps - WHOLE_LAP_SLACK) : Math.round(laps);
    return cycle / Math.max(1, whole);
  };
  const crossTime = crossTimeAt(lapTime);
  const arrivalAt = totalsToEntry(crossTime, edgeTime);

  const nodeWave = new Map<string, WaveTiming>();
  const edgeWave = new Map<string, WaveTiming>();
  for (const [nodeId, arrival] of arrivalAt) {
    const ring = ringOf.get(nodeId);
    if (ring === "running") {
      // A lap is a crossing that starts again the moment it ends.
      const lap = lapTime(nodeId);
      nodeWave.set(nodeId, { start: round(arrival), duration: lap, cycle: lap });
    } else if (ring) {
      nodeWave.set(nodeId, { start: round(arrival), duration: crossTime(nodeId), cycle });
    }

    const via = routes.get(nodeId);
    if (via) {
      const departure = arrivalAt.get(via.sourceId)! + crossTime(via.sourceId);
      edgeWave.set(via.edgeId, {
        start: round(departure),
        duration: edgeTime(via.edgeId),
        cycle,
      });
    }
  }

  return { nodeWave, edgeWave, saturated: false };
}
