import { memo } from "react";
import type { WaveTiming } from "com.db.tws.xsight.flow.api";
import { useWaveStreak } from "./hooks/use-wave-streak";
import type { TrackEnds } from "./wave-track.utils";

export interface WaveStreakProps extends WaveTiming {
  /** SVG path data of the line the wave travels — the ring or the edge itself. */
  path: string;
  /** CSS colour of that line; the swell and its glow are drawn in it. */
  color: string;
  /** Stroke width of that line in px; the swell widens from it. */
  baseWidth: number;
  /**
   * `true` when the line is a closed lap the wave never leaves (a running
   * ring): the swell wraps past the path's seam instead of entering at
   * one end and draining out of the other.
   */
  closed?: boolean;
  /**
   * The line's visible ends, in the path's own coordinates, when the path
   * runs on past them (an edge that starts underneath its source node).
   * The wave is drawn only between them. Pass a stable object.
   */
  ends?: TrackEnds;
}

/**
 * The progress wave on one line: the line itself swelling and glowing as
 * the wavefront passes (see `wave.constants.ts` for the shape). Draw it
 * over the line it belongs to, with the same path.
 *
 * `data-wave-start` / `-duration` / `-cycle` mirror the timing in
 * seconds, `data-wave-length` (set once the line has been measured) is
 * how many px of it the wave is drawn on, and `[data-wave-track]` carries
 * the line itself — so manual QA and E2E can read *where and when* the
 * wave is without decoding animation internals.
 */
export const WaveStreak = memo(function WaveStreak({
  path,
  color,
  baseWidth,
  closed = false,
  ends,
  start,
  duration,
  cycle,
}: WaveStreakProps) {
  const { groupRef, filterId, haloBlur, layers, timing } = useWaveStreak({
    path,
    baseWidth,
    closed,
    ends,
    start,
    duration,
    cycle,
  });

  return (
    <g
      ref={groupRef}
      color={color}
      className="pointer-events-none"
      data-wave-streak={closed ? "loop" : "transit"}
      data-wave-start={timing.start}
      data-wave-duration={timing.duration}
      data-wave-cycle={timing.cycle}
    >
      {/* Soft glow. The region is widened because a swell on a straight
          line has an almost flat bounding box, and the default margin
          would clip the blur. sRGB skips two colour-space conversions. */}
      <filter
        id={filterId}
        x="-50%"
        y="-50%"
        width="200%"
        height="200%"
        colorInterpolationFilters="sRGB"
      >
        <feGaussianBlur stdDeviation={haloBlur} />
      </filter>
      {/* The line the wave follows. Never painted — it is what the swell
          is measured along. */}
      <path data-wave-track d={path} fill="none" />
      {/* Outlines are written per frame by `useWaveStreak`; with no `d`
          (reduced motion never mounts us, jsdom cannot measure paths)
          a layer paints nothing. */}
      {layers.map((layer) => (
        <path
          key={layer.id}
          data-wave-layer={layer.id}
          filter={layer.filter}
          className={layer.className}
        />
      ))}
    </g>
  );
});
