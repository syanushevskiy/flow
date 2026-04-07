/**
 * A synchronized "comet" dot that travels along an edge path as part of a
 * coordinated progress wave spanning multiple edges.
 *
 * Uses dangerouslySetInnerHTML to ensure SVG SMIL attributes (keyTimes,
 * keyPoints, calcMode) are preserved — React can strip them in JSX.
 */

import { generateCometSvg } from "../../lib/generate-comet-svg";

interface WaveDotProps {
  path: string;
  /** Fraction [0,1] — when this edge's segment starts in the cycle */
  waveOffset: number;
  /** Fraction [0,1] — duration of this edge's segment relative to cycle */
  waveSegment: number;
  /** Total cycle duration in seconds */
  waveCycle: number;
  /** Number of tail particles (default 16) */
  tailCount?: number;
}

export function WaveDot({
  path,
  waveOffset,
  waveSegment,
  waveCycle,
  tailCount,
}: WaveDotProps) {
  const html = generateCometSvg({
    path,
    waveOffset,
    waveSegment,
    waveCycle,
    tailCount,
  });
  return <g dangerouslySetInnerHTML={{ __html: html }} />;
}
