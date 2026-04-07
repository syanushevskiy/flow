/**
 * Generates SVG markup for a comet (head + glow + exponentially decaying tail)
 * that travels along the given path during a specific time window of a repeating cycle.
 */

const DEFAULT_TAIL_COUNT = 16;
const HEAD_RADIUS = 5;
const GLOW_RADIUS = 10;
const GLOW_OPACITY = 0.25;
const MIN_TAIL_RADIUS = 1.5;
const TAIL_DURATION = 0.35; // seconds — total spread of the tail behind the head
const DECAY_RATE = 4;       // exponential steepness

export interface CometParams {
  path: string;
  /** Fraction [0,1] — when this segment starts in the cycle */
  waveOffset: number;
  /** Fraction [0,1] — duration of this segment relative to cycle */
  waveSegment: number;
  /** Total cycle duration in seconds */
  waveCycle: number;
  /** Number of tail particles (default 16) */
  tailCount?: number;
  /** CSS color value */
  color?: string;
}

export function generateCometSvg({
  path,
  waveOffset,
  waveSegment,
  waveCycle,
  tailCount = DEFAULT_TAIL_COUNT,
  color = "var(--color-node-running)",
}: CometParams): string {
  const end = waveOffset + waveSegment;
  const isFirst = waveOffset <= 0;
  const isLast = end >= 1;

  let motionKeyTimes: string;
  let motionKeyPoints: string;
  let visKeyTimes: string;

  if (isFirst && isLast) {
    motionKeyTimes = "0;1";
    motionKeyPoints = "0;1";
    visKeyTimes = "0;1";
  } else if (isFirst) {
    motionKeyTimes = `0;${end};1`;
    motionKeyPoints = "0;1;1";
    visKeyTimes = `0;${end};1`;
  } else if (isLast) {
    motionKeyTimes = `0;${waveOffset};1`;
    motionKeyPoints = "0;0;1";
    visKeyTimes = `0;${waveOffset};1`;
  } else {
    motionKeyTimes = `0;${waveOffset};${end};1`;
    motionKeyPoints = "0;0;1;1";
    visKeyTimes = `0;${waveOffset};${end};1`;
  }

  function opacityValues(peak: number): string {
    const v = peak.toFixed(3);
    if (isFirst && isLast) return `${v};${v}`;
    if (isFirst) return `${v};0;0`;
    if (isLast) return `0;${v};${v}`;
    return `0;${v};0;0`;
  }

  const dur = `${waveCycle}s`;
  const escapedPath = path.replace(/"/g, "&quot;");
  const delayStep = TAIL_DURATION / tailCount;

  function particle(r: number, opacity: number, delay: number): string {
    const begin = delay > 0 ? `begin="${delay.toFixed(4)}"` : "";
    return `<circle r="${r.toFixed(2)}" fill="${color}" opacity="0">
      <animateMotion dur="${dur}" ${begin} repeatCount="indefinite"
        keyTimes="${motionKeyTimes}" keyPoints="${motionKeyPoints}"
        calcMode="linear" path="${escapedPath}" />
      <animate attributeName="opacity" dur="${dur}" ${begin} repeatCount="indefinite"
        keyTimes="${visKeyTimes}" values="${opacityValues(opacity)}" calcMode="discrete" />
    </circle>`;
  }

  let html = particle(HEAD_RADIUS, 1, 0);
  html += particle(GLOW_RADIUS, GLOW_OPACITY, 0);

  for (let i = 1; i <= tailCount; i++) {
    const t = i / tailCount;
    const opacity = Math.exp(-DECAY_RATE * t);
    const r = HEAD_RADIUS - (HEAD_RADIUS - MIN_TAIL_RADIUS) * t;
    html += particle(r, opacity, i * delayStep);
  }

  return html;
}
