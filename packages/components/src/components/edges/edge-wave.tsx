import { WaveStreak } from "../wave/wave-streak";
import { useEdgeWave, type UseEdgeWaveOptions } from "./hooks/use-edge-wave";

export interface EdgeWaveProps extends UseEdgeWaveOptions {
  /** The edge's own SVG path; the wave is drawn on exactly this line. */
  path: string;
  /** Colour the edge swells and glows in as the wavefront passes. */
  color: string;
  /** The edge's stroke width in px; the swell widens from it. */
  baseWidth: number;
}

/**
 * The progress wave on an edge. Every edge type renders one, so the wave
 * stays on screen the whole way from the source to the running node —
 * whichever kinds of edge the path happens to be made of. Renders nothing
 * for an edge that is not on a running path.
 */
export function EdgeWave({ path, color, baseWidth, ...edge }: EdgeWaveProps) {
  const wave = useEdgeWave(edge);

  return wave ? (
    <WaveStreak path={path} color={color} baseWidth={baseWidth} ends={wave.ends} {...wave.timing} />
  ) : null;
}
