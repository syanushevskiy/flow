import { useContext, useMemo } from "react";
import type { RingStatus, RingType, WaveTiming } from "com.db.tws.xsight.flow.api";
import { DEFAULT_WAVE_SPEED } from "com.db.tws.xsight.flow.core";
import { useFlowRenderPrefs } from "../../flow-render-prefs-context";
import { useProgressWaveContext } from "../../progress-wave-context";
import { useWaveEnabled } from "../../wave/hooks/use-wave-enabled";
import { HandleOrientationContext } from "../handle-orientation-context";
import {
  RING_STROKE,
  ringBox,
  ringLapLength,
  ringWavePaths,
  type NodeBorder,
} from "../ring-geometry.utils";

const RING_COLORS: Record<RingStatus, string> = {
  success: "var(--color-node-success)",
  running: "var(--color-node-running)",
  failed: "var(--color-node-failed)",
};

export interface UseStatusRingOptions {
  status: RingStatus;
  height: number;
  border: NodeBorder | undefined;
  variant: RingType;
  /** Id of the node the ring belongs to — how it finds its place on the wave path. */
  nodeId: string | undefined;
}

/** The progress wave on this ring: the line it follows and when it is there. */
export interface StatusRingWave {
  path: string;
  /** `true` for the lap round a running ring, `false` for a crossing. */
  closed: boolean;
  timing: WaveTiming;
}

/**
 * Geometry and wave for one {@link StatusRing}.
 *
 * The wave has two forms. A **running** ring keeps a swell circling it —
 * on its own, or in step with the wave path it anchors. Any other ring
 * only shows the wave while the wavefront crosses it on the way to a
 * running node further on.
 */
export function useStatusRing({ status, height, border, variant, nodeId }: UseStatusRingOptions) {
  const { cometAnimation } = useFlowRenderPrefs();
  const waveEnabled = useWaveEnabled();
  const orientation = useContext(HandleOrientationContext);
  // Read here, not handed down by the node: a change to the wave then
  // re-renders the ring alone instead of the whole node around it.
  const { nodeWave } = useProgressWaveContext();
  const timing = nodeId === undefined ? undefined : nodeWave.get(nodeId);

  const box = useMemo(() => ringBox(height, variant, border), [height, variant, border]);

  const wave = useMemo((): StatusRingWave | null => {
    if (!waveEnabled) return null;
    const paths = ringWavePaths(box, orientation);
    if (status === "running") {
      // On no wave path, the ring simply laps at the wave's own pace.
      const lap = ringLapLength(box.rect) / DEFAULT_WAVE_SPEED;
      return {
        path: paths.loop,
        closed: true,
        timing: timing ?? { start: 0, duration: lap, cycle: lap },
      };
    }
    return timing ? { path: paths.transit, closed: false, timing } : null;
  }, [waveEnabled, box, orientation, status, timing]);

  return {
    /** Places the `<svg>` over the node so the ring lands on (or around) its border. */
    frame: { top: box.top, left: box.left, width: box.svgWidth, height: box.svgHeight },
    /** Shared by the base ring and the failure flash — same shape, different stroke. */
    ringRect: {
      x: box.rect.x,
      y: box.rect.y,
      width: box.rect.width,
      height: box.rect.height,
      rx: box.rect.radius,
      ry: box.rect.radius,
      fill: "none" as const,
    },
    color: RING_COLORS[status],
    strokeWidth: RING_STROKE,
    wave,
    /**
     * Whether one-shot status effects (the ring fading in, the flash of a
     * failure) may play. They follow the user's animation switch alone —
     * like the count flash on the context chip — and are *not* held back
     * when a busy canvas pauses the wave: that is exactly when a failure
     * most needs to be seen. They are CSS and honour reduced motion
     * themselves.
     */
    effects: cometAnimation,
  };
}
