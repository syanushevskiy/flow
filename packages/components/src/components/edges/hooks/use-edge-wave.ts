import { useMemo } from "react";
import type { WaveTiming } from "com.db.tws.xsight.flow.api";
import { useProgressWaveContext } from "../../progress-wave-context";
import { useWaveEnabled } from "../../wave/hooks/use-wave-enabled";
import type { TrackEnds } from "../../wave/wave-track.utils";

export interface UseEdgeWaveOptions {
  /** React Flow edge id — looks up this edge's place on the wave path. */
  edgeId: string;
  /** Centre of the handle the edge leaves from, in flow coordinates. */
  sourceX: number;
  sourceY: number;
  /** Centre of the handle the edge arrives at, in flow coordinates. */
  targetX: number;
  targetY: number;
}

export interface EdgeWaveState {
  /** When the wave crosses this edge. */
  timing: WaveTiming;
  /** The two handles: the wave is drawn on the stretch of the edge between them. */
  ends: TrackEnds;
}

/**
 * When and where the progress wave is on one edge, or `null` when it
 * does not touch it — the edge is off every running path, or the wave is
 * switched off (toolbar toggle, too many running nodes, reduced motion).
 *
 * The timing comes from `ProgressWaveContext.edgeWave`, derived from the
 * graph by `deriveProgressWave`; hosts never author it on the edge.
 */
export function useEdgeWave({
  edgeId,
  sourceX,
  sourceY,
  targetX,
  targetY,
}: UseEdgeWaveOptions): EdgeWaveState | null {
  const enabled = useWaveEnabled();
  const timing = useProgressWaveContext().edgeWave.get(edgeId);
  return useMemo(
    () =>
      enabled && timing
        ? { timing, ends: { from: { x: sourceX, y: sourceY }, to: { x: targetX, y: targetY } } }
        : null,
    [enabled, timing, sourceX, sourceY, targetX, targetY],
  );
}
