import { WAVE_TRACK_STEP } from "./wave.constants";

export interface Point {
  x: number;
  y: number;
}

/**
 * A line the wave travels, measured once into evenly spaced points so
 * every animation frame can find "the point `at` px along" with plain
 * arithmetic instead of asking the browser to walk the path again.
 */
export interface WaveTrack {
  /** Total length in px. */
  length: number;
  /** Distance in px between neighbouring `points`. */
  step: number;
  points: ReadonlyArray<Point>;
}

/**
 * The visible ends of a line whose path runs on past them. An edge's
 * path can start inside its source node — the layout places the port
 * where it assumes the node ends, and a taller node covers the first
 * stretch. Given the handle the edge really leaves from (`from`) and the
 * one it arrives at (`to`), the track is cut back to the stretch between
 * them, so the wave is never drawn on a part of the line nobody can see.
 */
export interface TrackEnds {
  from?: Point;
  to?: Point;
}

/**
 * Most of a line that may be cut from one end, so a clip can never erase
 * it. Exported for whoever *predicts* a clip (the editor, timing the wave
 * before anything is drawn), so the prediction is held to the same limit.
 */
export const MAX_TRACK_CLIP_SHARE = 1 / 3;

/**
 * How far `target` lies past `origin` along `towards` (the line's
 * direction there), in px. Measured along the line only: a target that
 * sits off to one side of it — not ahead — yields no distance.
 */
function distanceAlong(origin: Point, towards: Point, target: Point): number {
  const dx = towards.x - origin.x;
  const dy = towards.y - origin.y;
  const size = Math.hypot(dx, dy);
  return size === 0 ? 0 : ((target.x - origin.x) * dx + (target.y - origin.y) * dy) / size;
}

/**
 * Measures an SVG path into a {@link WaveTrack}, cut back to `ends` when
 * given. Returns `null` where the browser cannot measure paths (jsdom) or
 * the path is empty — the wave is then simply not drawn.
 */
export function measureTrack(path: SVGPathElement, ends: TrackEnds = {}): WaveTrack | null {
  if (typeof path.getTotalLength !== "function") return null;
  const total = path.getTotalLength();
  if (!(total > 0)) return null;
  const segments = Math.max(1, Math.ceil(total / WAVE_TRACK_STEP));
  const step = total / segments;
  const points = Array.from({ length: segments + 1 }, (_, i) => {
    const { x, y } = path.getPointAtLength(i * step);
    return { x, y };
  });

  // Whole steps to drop from each end; at least one segment always survives.
  const mostSteps = Math.floor(segments * MAX_TRACK_CLIP_SHARE);
  const stepsToDrop = (distance: number): number =>
    Math.min(mostSteps, Math.max(0, Math.round(distance / step)));
  const lead = ends.from ? stepsToDrop(distanceAlong(points[0], points[1], ends.from)) : 0;
  const trail = ends.to
    ? stepsToDrop(distanceAlong(points[segments], points[segments - 1], ends.to))
    : 0;

  const kept = points.slice(lead, segments + 1 - trail);
  return { length: (kept.length - 1) * step, step, points: kept };
}

/** The point `at` px along the track, clamped to its two ends. */
export function trackPoint({ points, step, length }: WaveTrack, at: number): Point {
  const position = Math.min(Math.max(at, 0), length) / step;
  const index = Math.min(Math.floor(position), points.length - 2);
  const from = points[index];
  const to = points[index + 1];
  const t = position - index;
  return { x: from.x + (to.x - from.x) * t, y: from.y + (to.y - from.y) * t };
}

/**
 * Unit vector pointing along the track at `at` px — the direction the
 * wave is travelling there. Read off the measured points either side, so
 * it turns smoothly through a corner instead of snapping.
 */
export function trackDirection(track: WaveTrack, at: number): Point {
  const before = trackPoint(track, at - track.step);
  const after = trackPoint(track, at + track.step);
  const dx = after.x - before.x;
  const dy = after.y - before.y;
  const size = Math.hypot(dx, dy);
  return size === 0 ? { x: 1, y: 0 } : { x: dx / size, y: dy / size };
}
