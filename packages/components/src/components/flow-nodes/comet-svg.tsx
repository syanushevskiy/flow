import { memo, useEffect, useMemo, useRef } from "react";

/**
 * Visual contract is identical to the old SMIL implementation:
 *  - A bright head circle of radius {@link HEAD_RADIUS} at full opacity.
 *  - A wider, soft glow of {@link GLOW_RADIUS} at {@link GLOW_OPACITY}.
 *  - {@link DEFAULT_TAIL_COUNT} tail particles trailing behind, opacity
 *    decaying exponentially per {@link DECAY_RATE} and radius lerping
 *    from `HEAD_RADIUS` down to {@link MIN_TAIL_RADIUS}.
 *
 * Implementation diverges from SMIL: each particle is a real React-
 * rendered `<circle>` with `offset-path` set on it, and we drive the
 * `offset-distance` + `opacity` properties via the Web Animations API
 * (`element.animate(...)`). WAAPI animations on these properties are
 * compositor-promoted in Chromium / Edge / WebKit / Firefox, so the
 * animation cost moves off the main thread — which is exactly what
 * SMIL doesn't do, and exactly what was costing us frames on the 10×
 * stress test.
 */

/**
 * Default tail particle count. WAAPI animation creation is fast but
 * not free — keeping the head + glow + a short tail (≈ 6 dots) gives
 * the same visual identity as the old 16-particle tail for an ~60%
 * reduction in `element.animate()` calls per comet. Callers that want
 * the longer trail can override via `ringWave.tailCount` or the
 * `tailCount` prop on `<CometSvg>` directly.
 */
const DEFAULT_TAIL_COUNT = 6;
const HEAD_RADIUS = 5;
const GLOW_RADIUS = 10;
const GLOW_OPACITY = 0.25;
const MIN_TAIL_RADIUS = 1.5;
/** Total spread of the tail behind the head, in seconds. */
const TAIL_DURATION = 0.35;
const DECAY_RATE = 4;

export interface CometSvgProps {
  /** SVG path data the comet travels along. */
  path: string;
  /** Fraction `[0,1]` of the cycle at which the visible window starts. */
  waveOffset: number;
  /** Fraction `[0,1]` of the cycle the comet is visible for. */
  waveSegment: number;
  /** Total cycle duration in seconds. */
  waveCycle: number;
  /** Tail particle count (default {@link DEFAULT_TAIL_COUNT}). */
  tailCount?: number;
  /** CSS colour applied to every particle. */
  color?: string;
}

interface Particle {
  r: number;
  peak: number;
  delay: number;
}

/**
 * Static per-particle descriptors — head, glow, then `tailCount`
 * exponentially-decaying tail dots. Built once per `tailCount` value
 * (small int) and reused for every `<CometSvg>` instance.
 */
function buildParticles(tailCount: number): ReadonlyArray<Particle> {
  const out: Particle[] = [
    { r: HEAD_RADIUS, peak: 1, delay: 0 },
    { r: GLOW_RADIUS, peak: GLOW_OPACITY, delay: 0 },
  ];
  const delayStep = TAIL_DURATION / tailCount;
  for (let i = 1; i <= tailCount; i++) {
    const t = i / tailCount;
    out.push({
      r: HEAD_RADIUS - (HEAD_RADIUS - MIN_TAIL_RADIUS) * t,
      peak: Math.exp(-DECAY_RATE * t),
      delay: i * delayStep,
    });
  }
  return out;
}

/**
 * Builds a WAAPI keyframe set that mirrors the old SMIL
 * `keyTimes`/`keyPoints` discrete-step behaviour: the particle is
 * pinned at the path start with opacity 0 until `waveOffset`, jumps
 * to `peak` opacity and travels linearly to the end, then pins at
 * the end with opacity 0 until the cycle wraps. WAAPI keyframes use
 * fractional `offset` values; identical adjacent offsets produce the
 * step jump.
 *
 * Edge cases match the SMIL implementation:
 *  - `waveOffset === 0` collapses to "visible from start"
 *  - `waveOffset + waveSegment >= 1` collapses to "visible to end"
 *  - both → permanently visible across the cycle
 */
function buildKeyframes(waveOffset: number, waveSegment: number, peak: number): Keyframe[] {
  const start = Math.max(0, Math.min(1, waveOffset));
  const end = Math.max(start, Math.min(1, waveOffset + waveSegment));
  const isFirst = start <= 0;
  const isLast = end >= 1;

  if (isFirst && isLast) {
    return [
      { offsetDistance: "0%", opacity: peak, offset: 0 },
      { offsetDistance: "100%", opacity: peak, offset: 1 },
    ];
  }
  if (isFirst) {
    return [
      { offsetDistance: "0%", opacity: peak, offset: 0 },
      { offsetDistance: "100%", opacity: peak, offset: end },
      { offsetDistance: "100%", opacity: 0, offset: end },
      { offsetDistance: "100%", opacity: 0, offset: 1 },
    ];
  }
  if (isLast) {
    return [
      { offsetDistance: "0%", opacity: 0, offset: 0 },
      { offsetDistance: "0%", opacity: 0, offset: start },
      { offsetDistance: "0%", opacity: peak, offset: start },
      { offsetDistance: "100%", opacity: peak, offset: 1 },
    ];
  }
  return [
    { offsetDistance: "0%", opacity: 0, offset: 0 },
    { offsetDistance: "0%", opacity: 0, offset: start },
    { offsetDistance: "0%", opacity: peak, offset: start },
    { offsetDistance: "100%", opacity: peak, offset: end },
    { offsetDistance: "100%", opacity: 0, offset: end },
    { offsetDistance: "100%", opacity: 0, offset: 1 },
  ];
}

/**
 * Some browsers' compositor implementations require both
 * `offsetPath` *and* an initial `offsetDistance` to be present on the
 * style attribute for offset-path layout to kick in cleanly. Setting
 * them inline avoids a flash where the particle paints at (0,0)
 * before WAAPI takes over.
 */
function particleStyle(path: string): React.CSSProperties {
  return {
    offsetPath: `path("${path}")`,
    offsetDistance: "0%",
    offsetRotate: "0deg",
  };
}

export const CometSvg = memo(function CometSvg({
  path,
  waveOffset,
  waveSegment,
  waveCycle,
  tailCount = DEFAULT_TAIL_COUNT,
  color = "var(--color-node-running)",
}: CometSvgProps) {
  const groupRef = useRef<SVGGElement>(null);
  const particles = useMemo(() => buildParticles(tailCount), [tailCount]);

  useEffect(() => {
    const group = groupRef.current;
    if (!group) return;
    const els = group.querySelectorAll<SVGCircleElement>("circle[data-comet-particle]");
    // WAAPI guard — jsdom (unit tests) and very old browsers ship
    // `Element` without `.animate`. Without WAAPI the comets stay
    // static at the path start; the static ring still renders.
    const sample = els[0];
    if (!sample || typeof sample.animate !== "function") return;
    const duration = waveCycle * 1000;
    const animations: Animation[] = [];
    els.forEach((el, i) => {
      const p = particles[i];
      if (!p) return;
      // Negative delay lets the tail dots start mid-cycle so they
      // appear "behind" the head from frame 0 (matches SMIL's
      // `begin=delay` semantics on a `repeatCount="indefinite"` loop).
      const animation = el.animate(buildKeyframes(waveOffset, waveSegment, p.peak), {
        duration,
        iterations: Infinity,
        delay: -p.delay * 1000,
        easing: "linear",
      });
      animations.push(animation);
    });
    return () => {
      for (const a of animations) a.cancel();
    };
    // `particles` identity is stable per `tailCount`, so it's a safe dep.
  }, [path, waveOffset, waveSegment, waveCycle, particles]);

  const style = useMemo(() => particleStyle(path), [path]);

  return (
    <g ref={groupRef}>
      {particles.map((p, i) => (
        <circle
          key={i}
          data-comet-particle
          r={p.r.toFixed(2)}
          fill={color}
          opacity={0}
          style={style}
        />
      ))}
    </g>
  );
});

CometSvg.displayName = "CometSvg";
