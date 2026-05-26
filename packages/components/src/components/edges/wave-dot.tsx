/**
 * A synchronized "comet" dot that travels along an edge path as part of
 * a coordinated progress wave spanning multiple edges. Suppressed
 * entirely when `FlowRenderPrefsContext.cometAnimation` is `false`
 * (toolbar toggle) — the static edge stroke still renders elsewhere.
 *
 * Delegates to the shared {@link CometSvg} for actual rendering — the
 * WAAPI-backed implementation that runs on the compositor instead of
 * the per-frame SMIL path the rest of the canvas used to pay for.
 */

import { CometSvg } from "../flow-nodes/comet-svg";
import { useFlowRenderPrefs } from "../flow-render-prefs-context";

interface WaveDotProps {
  path: string;
  /** Fraction `[0,1]` — when this edge's segment starts in the cycle. */
  waveOffset: number;
  /** Fraction `[0,1]` — duration of this edge's segment relative to cycle. */
  waveSegment: number;
  /** Total cycle duration in seconds. */
  waveCycle: number;
  /** Number of tail particles (default 16). */
  tailCount?: number;
}

export function WaveDot({ path, waveOffset, waveSegment, waveCycle, tailCount }: WaveDotProps) {
  const { cometAnimation } = useFlowRenderPrefs();
  if (!cometAnimation) return null;
  return (
    <CometSvg
      path={path}
      waveOffset={waveOffset}
      waveSegment={waveSegment}
      waveCycle={waveCycle}
      tailCount={tailCount}
    />
  );
}
