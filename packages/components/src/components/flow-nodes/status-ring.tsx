import { generateCometSvg } from "../../lib/generate-comet-svg";
import { NODE_WIDTH } from "./node-constants";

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

/** Data driving the animated comet wave around a status ring. */
export interface RingWaveData {
  offset: number;
  segment: number;
  cycle: number;
  tailCount?: number;
}

/** Visual status of a flow node's ring indicator. */
export type RingStatus = "success" | "running" | "failed";

/** Ring placement variant: `"outer"` (default gap) or `"inset"` (hugs the node border). */
export type RingVariant = "outer" | "inset";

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
  variant?: RingVariant;
}

/** Animated SVG ring rendered around a flow node to indicate status. */
export function StatusRing({ status, height, ringWave, variant = "outer" }: StatusRingProps) {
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

  // Compute ring path from left-center to right-center via the top
  let cometHtml: string | undefined;
  if (ringWave) {
    const rx = RING_STROKE / 2;
    const ry = RING_STROKE / 2;
    const rw = svgW - RING_STROKE;
    const rh = svgH - RING_STROKE;
    const cr = cornerRadius;

    const ringPath = [
      `M ${rx} ${ry + rh / 2}`,
      `L ${rx} ${ry + cr}`,
      `A ${cr} ${cr} 0 0 1 ${rx + cr} ${ry}`,
      `L ${rx + rw - cr} ${ry}`,
      `A ${cr} ${cr} 0 0 1 ${rx + rw} ${ry + cr}`,
      `L ${rx + rw} ${ry + rh / 2}`,
    ].join(" ");

    cometHtml = generateCometSvg({
      path: ringPath,
      waveOffset: ringWave.offset,
      waveSegment: ringWave.segment,
      waveCycle: ringWave.cycle,
      tailCount: ringWave.tailCount,
    });
  }

  return (
    <svg
      className="absolute pointer-events-none"
      style={{ top: -offset, left: -offset, width: svgW, height: svgH }}
    >
      {/* Solid base ring — always visible, edge flows into this */}
      <rect {...rectProps} stroke={color} strokeWidth={RING_STROKE} />
      {/* Wave overlay — only for running, travels on top of the solid ring */}
      {status === "running" && (
        <rect
          {...rectProps}
          stroke={WAVE_GLOW_COLORS.running}
          strokeWidth={RING_STROKE + 4}
          pathLength={100}
          strokeDasharray="15 85"
          strokeLinecap="round"
          style={{ animation: "ringWave 2s linear infinite" }}
        />
      )}
      {/* Progress wave comet traversing the ring */}
      {cometHtml && <g dangerouslySetInnerHTML={{ __html: cometHtml }} />}
    </svg>
  );
}
