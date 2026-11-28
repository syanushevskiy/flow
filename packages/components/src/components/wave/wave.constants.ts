import { DEFAULT_WAVE_SPEED } from "com.db.tws.xsight.flow.core";

/**
 * The shape of the progress wave.
 *
 * The wave is not a separate object riding on a line — it is the line
 * itself, swelling and glowing as the wavefront passes. Each layer is a
 * smooth outline drawn around the line's own path: exactly as wide as the
 * line where the swell begins and ends, fattest a little behind the
 * wavefront. Three layers make it up, back to front:
 *
 *  - `halo` — wide, translucent and blurred: the glow.
 *  - `body` — opaque, in the line's own colour: the line getting wider.
 *  - `core` — a narrow streak down the middle that gives the swell its
 *    depth. Near-white on a dark canvas, where it is the glare the eye
 *    follows; a deeper shade of the line's colour on a light canvas,
 *    where white would read as a gap in the line.
 *
 * Colours and theme differences live in `globals.css` (`--wave-*`); the
 * overall size is scaled by the canvas's `waveSize` preference.
 */
export type WaveLayerId = "halo" | "body" | "core";

export interface WaveLayer {
  id: WaveLayerId;
  /**
   * Width in px at the ends of the swell, as a share of the line's own
   * width: `1` starts flush with the line, `0` starts from nothing.
   */
  rest: number;
  /** Width in px added at the fattest point of the swell. */
  grow: number;
  /**
   * Shapes how the width builds up along the swell: `1` follows the
   * swell's own curve, larger values keep the layer slim for longer so
   * it reads as shorter than the layers below it.
   */
  taper: number;
}

/**
 * Painted in this order: glow first, glare last. These are the sizes at
 * a `waveSize` of `1` — what the toolbar slider shows as 100%, in the
 * middle of its range.
 */
export const WAVE_LAYERS: ReadonlyArray<WaveLayer> = [
  { id: "halo", rest: 1, grow: 12.6, taper: 1.2 },
  { id: "body", rest: 1, grow: 4.2, taper: 1 },
  { id: "core", rest: 0, grow: 1.26, taper: 1.6 },
];

/** Length of the swell, in px at the reference speed. */
const WAVE_LENGTH_PX = 112;

/**
 * Length of the swell as travel time, in seconds. Time, not pixels, is
 * what lets the wave cross from one line to the next without a seam: the
 * tail keeps draining out of the line behind for exactly this long after
 * the wavefront has moved on.
 */
export const WAVE_LENGTH_SECONDS = WAVE_LENGTH_PX / DEFAULT_WAVE_SPEED;

/**
 * Most of a closed line (a running ring) the swell may cover. A big wave
 * on a small ring would otherwise wrap round and meet its own tail — a
 * ring lit all the way round is no wave at all.
 */
export const WAVE_MAX_LAP_SHARE = 0.5;

/**
 * Where the swell is fattest, measured from its tail (`0`) to the
 * wavefront (`1`). Past the middle, so it rises quickly at the front and
 * trails off slowly behind — it reads as moving even in a still frame.
 */
export const WAVE_PEAK = 0.7;

/** Blur radius of the halo, in px. */
export const WAVE_HALO_BLUR = 2.1;

/** Spacing, in px, of the points the wave's outline is drawn through. */
export const WAVE_OUTLINE_STEP = 4;
/** Spacing, in px, at which a line is measured once so the wave can follow it. */
export const WAVE_TRACK_STEP = 2;
