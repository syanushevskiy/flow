import { WAVE_OUTLINE_STEP, WAVE_PEAK, type WaveLayer } from "./wave.constants";
import { trackDirection, trackPoint, type Point, type WaveTrack } from "./wave-track.utils";
import type { WaveSpan } from "./wave.utils";

/** Smooth 0 → 1 ramp with a flat start and a flat end. */
const ease = (t: number): number => t * t * (3 - 2 * t);

/**
 * How swollen the line is at `along` the swell — `0` at the end of the
 * tail, `1` at the fattest point ({@link WAVE_PEAK}), back to `0` at the
 * wavefront. Flat at both ends, so the swell grows out of the line and
 * settles back into it with no visible shoulder.
 */
export const swellAt = (along: number): number =>
  along <= 0 || along >= 1
    ? 0
    : along < WAVE_PEAK
      ? ease(along / WAVE_PEAK)
      : ease((1 - along) / (1 - WAVE_PEAK));

/**
 * Width of a layer, in px, on a line `baseWidth` px wide where the swell
 * is `swell` (0–1). `size` scales how much the layer adds, never the
 * line's own width — a bigger wave still grows out of the same line.
 */
export const layerWidth = (
  layer: WaveLayer,
  baseWidth: number,
  swell: number,
  size: number = 1,
): number => baseWidth * layer.rest + layer.grow * size * swell ** layer.taper;

/** Straight pieces a rounded end of the outline is drawn with. */
const CAP_POINTS = 6;

const format = ({ x, y }: Point): string => `${x.toFixed(2)} ${y.toFixed(2)}`;

/**
 * Half-circle closing one end of the outline: from the left edge, round
 * the outside, to the right edge. `forward` caps the leading end, else
 * the trailing one.
 */
function roundCap(centre: Point, direction: Point, radius: number, forward: boolean): Point[] {
  const facing = forward ? 1 : -1;
  return Array.from({ length: CAP_POINTS + 1 }, (_, i) => {
    // Sweeps from the left normal, through the travel direction, to the right normal.
    const angle = (Math.PI * i) / CAP_POINTS;
    const across = Math.cos(angle) * radius;
    const outward = Math.sin(angle) * radius * facing;
    return {
      x: centre.x + direction.y * across + direction.x * outward,
      y: centre.y - direction.x * across + direction.y * outward,
    };
  });
}

/** One point of the swell's spine: where it is, which way it runs, how swollen it is there. */
export interface SwellStation {
  centre: Point;
  /** Unit vector along the line, in the wave's direction of travel. */
  direction: Point;
  /** `0` (as thin as the line) to `1` (fattest) — see {@link swellAt}. */
  swell: number;
}

/**
 * The spine of the swell where it currently lies on `track`: evenly
 * spaced stations from its tail to the wavefront, following the line
 * through every bend. Empty when none of the swell is on the line.
 *
 * Every layer is drawn around the same spine, so it is worked out once
 * per frame and shared.
 *
 * Where the swell is only partly on the line — still entering, or already
 * draining into the next one — the spine stops at the line's end. On a
 * `closed` track (a ring's lap) it wraps past the seam instead.
 */
export function swellSpine(track: WaveTrack, span: WaveSpan, closed: boolean): SwellStation[] {
  const tail = span.tail * track.length;
  const head = span.head * track.length;
  const from = closed ? tail : Math.max(0, tail);
  const to = closed ? head : Math.min(track.length, head);
  if (!(to > from)) return [];

  const steps = Math.max(1, Math.ceil((to - from) / WAVE_OUTLINE_STEP));
  const wrap = (at: number): number =>
    closed ? ((at % track.length) + track.length) % track.length : at;
  return Array.from({ length: steps + 1 }, (_, i) => {
    const at = from + ((to - from) * i) / steps;
    return {
      centre: trackPoint(track, wrap(at)),
      direction: trackDirection(track, wrap(at)),
      swell: swellAt((at - tail) / (head - tail)),
    };
  });
}

/**
 * SVG path data for one layer of the swell, drawn around `spine`: at each
 * station it steps half of `width(swell)` to either side of the line.
 * `""` for an empty spine.
 *
 * Both ends are rounded. Where the spine was cut off at the end of the
 * line, the round end sits right on that end — it overlaps the matching
 * end on the neighbouring line, and the two read as one swell turning a
 * corner.
 */
export function swellOutline(
  spine: ReadonlyArray<SwellStation>,
  width: (swell: number) => number,
): string {
  if (spine.length === 0) return "";
  const halves = spine.map((station) => width(station.swell) / 2);
  const side = (sign: 1 | -1): Point[] =>
    spine.map(({ centre, direction }, i) => ({
      x: centre.x + direction.y * halves[i] * sign,
      y: centre.y - direction.x * halves[i] * sign,
    }));
  const first = spine[0];
  const last = spine[spine.length - 1];

  return `M ${[
    ...side(1),
    ...roundCap(last.centre, last.direction, halves[halves.length - 1], true),
    ...side(-1).reverse(),
    ...roundCap(first.centre, first.direction, halves[0], false).reverse(),
  ]
    .map(format)
    .join(" L ")} Z`;
}
