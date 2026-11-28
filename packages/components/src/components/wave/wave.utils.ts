import type { WaveTiming } from "com.db.tws.xsight.flow.api";
import { WAVE_LENGTH_SECONDS } from "./wave.constants";

/**
 * Where the swell is on a line, as fractions of the line's length: the
 * wavefront at `head`, the end of its tail at `tail`. Either may lie
 * outside `[0, 1]` — the part of the swell that has not entered the line
 * yet, or has already left it for the next one.
 */
export interface WaveSpan {
  tail: number;
  head: number;
}

/** Shortest crossing or cycle we animate — keeps a degenerate line from dividing by zero. */
const MIN_SECONDS = 0.001;

/** `value` wrapped into `[0, period)`, also for negative values. */
const wrap = (value: number, period: number): number => ((value % period) + period) % period;

/**
 * Where the swell is at `seconds` on the shared wave clock, or `null`
 * while no part of it is on the line. `length` is how long the swell is,
 * as travel time in seconds.
 *
 * Every line reads the same clock, which is what keeps separate rings and
 * edges in step no matter when each one mounted: the swell leaves one
 * exactly as it enters the next.
 */
export function waveSpan(
  timing: WaveTiming,
  seconds: number,
  length: number = WAVE_LENGTH_SECONDS,
): WaveSpan | null {
  const duration = Math.max(MIN_SECONDS, timing.duration);
  const sinceEntry = wrap(seconds - timing.start, Math.max(MIN_SECONDS, timing.cycle));
  // On the line from the moment the wavefront enters until the tail has
  // drained out of the far end. (A lap re-enters before that: never away.)
  return sinceEntry < duration + length
    ? { tail: (sinceEntry - length) / duration, head: sinceEntry / duration }
    : null;
}
