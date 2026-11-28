import type { RingStatus, RingType } from "com.db.tws.xsight.flow.api";
import { WaveStreak } from "../wave/wave-streak";
import { useStatusRing } from "./hooks/use-status-ring";
import type { NodeBorder } from "./ring-geometry.utils";
import { cn } from "../../lib/cn";

/**
 * Re-exported so callers that historically imported `RingStatus` /
 * `RingType` from `./status-ring` keep working. The canonical home is
 * now `api`, where they sit alongside the other wire-protocol types.
 */
export type { RingStatus, RingType } from "com.db.tws.xsight.flow.api";
/** Re-exported for the same reason — the geometry now lives in `ring-geometry.utils`. */
export { RING_GAP } from "./ring-geometry.utils";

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
  /** Measured height of the wrapped node's content (drives ring sizing). */
  height: number;
  /**
   * Measured border widths of the wrapped node. Defaults to the plain
   * 1 px border; pass the real one for a node whose border differs, or
   * the ring sits off-centre.
   */
  border?: NodeBorder;
  /**
   * Id of the wrapped node. With it the ring finds its own place on the
   * progress wave (`ProgressWaveContext`); without it a running ring just
   * laps on its own and any other ring shows no wave.
   */
  nodeId?: string;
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
   * transition (keyed by `status`). Both this and {@link appeared} play
   * only while the user's animation switch is on, and never under
   * `prefers-reduced-motion`. A busy canvas that pauses the wave does
   * *not* silence them.
   */
  flash?: boolean;
}

/** SVG ring rendered around a flow node to indicate status, carrying the progress wave. */
export function StatusRing({
  status,
  height,
  border,
  nodeId,
  variant = "outer",
  appeared = false,
  flash = false,
}: StatusRingProps) {
  const { frame, ringRect, color, strokeWidth, wave, effects } = useStatusRing({
    status,
    height,
    border,
    variant,
    nodeId,
  });

  return (
    <svg
      data-status-ring
      data-ring-variant={variant}
      className={cn(
        // `overflow-visible`: the wave swells and glows past the ring line,
        // and an `<svg>` clips to its own box by default — which would shave
        // the outer half off and leave what looks like a second line inside.
        "absolute pointer-events-none overflow-visible",
        // The ring fades in on the tick it first appears — instant under
        // reduced motion, and with the animation switch off.
        appeared && effects && "animate-[ringAppear_400ms_ease-out] motion-reduce:animate-none",
      )}
      style={frame}
    >
      {/* Solid base ring — always visible, edge flows into this. The stroke
          colour eases over 320ms so a status flip (e.g. running→failed)
          reads as a change rather than a snap; instant under reduced motion. */}
      <rect
        {...ringRect}
        stroke={color}
        strokeWidth={strokeWidth}
        className="[transition:stroke_320ms_ease] motion-reduce:transition-none"
      />
      {/* One-shot attention pulse — a same-geometry opacity fade (no growth
          → never clipped on inset rings). Keyed by `status` so it replays on
          each distinct transition (appear, then e.g. success→failed) but not
          on unrelated re-renders; hidden entirely under reduced motion and
          with the animation switch off. `forwards` holds the final (opacity
          0) keyframe: `flash` stays true while the node holds `failed`, so
          the rect stays mounted — without it the fade would revert to full
          opacity and leave a thick stroke behind. */}
      {flash && effects && (
        <rect
          key={status}
          {...ringRect}
          data-ring-flash
          stroke={color}
          strokeWidth={strokeWidth + 2}
          className="animate-[ringFlash_600ms_ease-out_forwards] motion-reduce:hidden"
        />
      )}
      {/* The progress wave: this very ring line swelling and glowing — a lap
          around a running node, a pass across any other. */}
      {wave && (
        <WaveStreak
          path={wave.path}
          color={color}
          baseWidth={strokeWidth}
          closed={wave.closed}
          {...wave.timing}
        />
      )}
    </svg>
  );
}
