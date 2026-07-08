import { useMemo } from "react";
import type { RingStatus, RingType, RingWaveData } from "com.db.tws.xsight.flow.api";
import { CometSvg } from "./comet-svg";
import { useFlowRenderPrefs } from "../flow-render-prefs-context";
import { NODE_WIDTH } from "./node-constants";
import { cn } from "../../lib/cn";

/**
 * Re-exported so callers that historically imported `RingStatus` /
 * `RingWaveData` / `RingType` from `./status-ring` keep working. The
 * canonical home is now `api`, where they sit alongside the other
 * wire-protocol types.
 */
export type { RingStatus, RingWaveData, RingType } from "com.db.tws.xsight.flow.api";

export const RING_GAP = 20;
const NODE_RADIUS = 8; // rounded-lg
const RING_RADIUS = NODE_RADIUS + RING_GAP;
const RING_STROKE = 2;

const RING_COLORS: Record<string, string> = {
  success: "hsl(var(--node-success))",
  running: "hsl(var(--node-running))",
  failed: "hsl(var(--node-failed))",
};

const WAVE_GLOW_COLORS: Record<string, string> = {
  running: "hsl(var(--node-running) / 0.8)",
};

export const STATUS_TAGS: Record<RingStatus, { label: string; color: string }> = {
  success: {
    label: "Completed",
    color: "text-node-success",
  },
  failed: {
    label: "Failed",
    color: "text-node-failed",
  },
  running: {
    label: "Attempted",
    color: "text-node-running",
  },
};

/** Props for the {@link StatusRing} SVG overlay. */
export interface StatusRingProps {
  /** Which status colour to use for the ring. */
  status: RingStatus;
  /** Measured height of the wrapped node (drives ring sizing). */
  height: number;
  /** Optional animated comet wave data. */
  ringWave?: RingWaveData;
  /** Ring placement variant (default `"outer"`). */
  variant?: RingType;
  /**
   * When `true`, fade the whole ring IN — the node just obtained a status on
   * a live tick (the ring appeared where there was none). A status arriving
   * from nothing has no colour to ease from, so this entrance is what makes
   * it legible. Parent gates it to real acquisitions (never first paint).
   */
  appeared?: boolean;
  /**
   * When `true`, play a one-shot red attention pulse — the ring ENTERED a
   * failed state (a new failure, the operator flinch). Rendered once per
   * transition (keyed by `status`). Both this and {@link appeared} gate on
   * the `cometAnimation` pref + `prefers-reduced-motion`.
   */
  flash?: boolean;
}

/** Animated SVG ring rendered around a flow node to indicate status. */
export function StatusRing({
  status,
  height,
  ringWave,
  variant = "outer",
  appeared = false,
  flash = false,
}: StatusRingProps) {
  const { cometAnimation } = useFlowRenderPrefs();
  const color = RING_COLORS[status];
  const isInset = variant === "inset";

  const svgW = isInset ? NODE_WIDTH + RING_STROKE : NODE_WIDTH + (RING_GAP + RING_STROKE) * 2;
  const svgH = isInset ? height + RING_STROKE : height + (RING_GAP + RING_STROKE) * 2;
  const offset = isInset ? RING_STROKE / 2 : RING_GAP + RING_STROKE;
  const cornerRadius = isInset ? NODE_RADIUS : RING_RADIUS;

  const rectProps = {
    x: RING_STROKE / 2,
    y: RING_STROKE / 2,
    width: svgW - RING_STROKE,
    height: svgH - RING_STROKE,
    rx: cornerRadius,
    ry: cornerRadius,
    fill: "none" as const,
  };

  // Ring path from left-center → top → right-center. Computed lazily
  // and memoised so the (only consumer, `<CometSvg>`) gets a stable
  // string reference across re-renders that don't change ring geometry.
  const ringPath = useMemo(() => {
    if (!ringWave || !cometAnimation) return undefined;
    const rx = RING_STROKE / 2;
    const ry = RING_STROKE / 2;
    const rw = svgW - RING_STROKE;
    const rh = svgH - RING_STROKE;
    const cr = cornerRadius;
    return [
      `M ${rx} ${ry + rh / 2}`,
      `L ${rx} ${ry + cr}`,
      `A ${cr} ${cr} 0 0 1 ${rx + cr} ${ry}`,
      `L ${rx + rw - cr} ${ry}`,
      `A ${cr} ${cr} 0 0 1 ${rx + rw} ${ry + cr}`,
      `L ${rx + rw} ${ry + rh / 2}`,
    ].join(" ");
  }, [ringWave, cometAnimation, svgW, svgH, cornerRadius]);

  return (
    <svg
      data-status-ring
      data-ring-variant={variant}
      className={cn(
        "absolute pointer-events-none",
        // The ring fades in on the tick it first appears — instant under
        // reduced motion and suppressed on large flows (comet off).
        appeared &&
          cometAnimation &&
          "animate-[ringAppear_400ms_ease-out] motion-reduce:animate-none",
      )}
      style={{ top: -offset, left: -offset, width: svgW, height: svgH }}
    >
      {/* Solid base ring — always visible, edge flows into this. The stroke
          colour eases over 320ms so a status flip (e.g. running→failed)
          reads as a change rather than a snap; instant under reduced motion. */}
      <rect
        {...rectProps}
        stroke={color}
        strokeWidth={RING_STROKE}
        className="[transition:stroke_320ms_ease] motion-reduce:transition-none"
      />
      {/* One-shot attention pulse — a same-geometry opacity fade (no growth
          → never clipped on inset rings). Keyed by `status` so it replays on
          each distinct transition (appear, then e.g. success→failed) but not
          on unrelated re-renders; hidden entirely under reduced motion and
          when perpetual animation is suppressed (large flows). `forwards`
          holds the final (opacity 0) keyframe: `flash` stays true while the
          node holds `failed`, so the rect stays mounted — without it the
          fade would revert to full opacity and leave a thick stroke behind. */}
      {flash && cometAnimation && (
        <rect
          key={status}
          {...rectProps}
          data-ring-flash
          stroke={color}
          strokeWidth={RING_STROKE + 2}
          className="animate-[ringFlash_600ms_ease-out_forwards] motion-reduce:hidden"
        />
      )}
      {/* Wave overlay — only for running, travels on top of the solid ring */}
      {status === "running" && cometAnimation && (
        <rect
          {...rectProps}
          stroke={WAVE_GLOW_COLORS.running}
          strokeWidth={RING_STROKE + 4}
          pathLength={100}
          strokeDasharray="15 85"
          strokeLinecap="round"
          className="animate-[ringWave_2s_linear_infinite]"
        />
      )}
      {/* Progress wave comet traversing the ring */}
      {ringWave && ringPath && (
        <CometSvg
          path={ringPath}
          waveOffset={ringWave.offset}
          waveSegment={ringWave.segment}
          waveCycle={ringWave.cycle}
          tailCount={ringWave.tailCount}
        />
      )}
    </svg>
  );
}
