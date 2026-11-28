import { memo } from "react";
import { BaseEdge, type EdgeProps } from "@xyflow/react";
import type { EdgeRoutingData } from "com.db.tws.xsight.flow.api";
import { useStatusEdge } from "./hooks/use-status-edge";
import { EdgeLabel } from "./edge-label";
import { EdgeWave } from "./edge-wave";

// Dash + marching-ants animation as Tailwind arbitrary utilities (the
// `flowEdgeDash` keyframes live in globals.css). The perpetual dash
// animation repaints `stroke-dasharray` every frame on EVERY default edge,
// which is the dominant idle paint cost on large flows — so it runs only
// while the canvas is animating (`useCanvasAnimated`: the same switch that
// stills the progress wave) and never under reduced motion. Off → static
// dashed edge, no repaint. `style` stays the React Flow passthrough for
// the computed/selection stroke.
const STATIC_EDGE_CLASS = "[stroke-dasharray:5_5]";
const ANIMATED_EDGE_CLASS = `${STATIC_EDGE_CLASS} animate-[flowEdgeDash_0.5s_linear_infinite] motion-reduce:animate-none`;

// A default edge is a neutral hairline with no status colour of its own.
// When the progress wave runs through it, it is carrying a running
// execution — so it lights up in the running colour.
const WAVE_COLOR = "var(--color-edge-running)";
/** React Flow's default edge stroke width. */
const EDGE_STROKE_WIDTH = 1;

export const AnimatedEdge = memo(function AnimatedEdge({
  id,
  sourceX,
  sourceY,
  targetX,
  targetY,
  sourcePosition,
  targetPosition,
  style,
  markerEnd,
  label,
  data,
}: EdgeProps) {
  const bag = data as { routing?: EdgeRoutingData; dimmed?: boolean } | undefined;
  const dimmed = bag?.dimmed === true;
  const { edgePath, labelX, labelY, animated } = useStatusEdge({
    sourceX,
    sourceY,
    sourcePosition,
    targetX,
    targetY,
    targetPosition,
    routing: bag?.routing,
  });

  return (
    // `data-dimmed` (not just opacity) so focus-mode dimming is a queryable
    // attribute — E2E and manual QA assert attributes, not computed styles.
    <g data-dimmed={dimmed || undefined} className={dimmed ? "opacity-25" : undefined}>
      <BaseEdge
        id={id}
        path={edgePath}
        markerEnd={markerEnd}
        className={animated ? ANIMATED_EDGE_CLASS : STATIC_EDGE_CLASS}
        style={style}
      />
      <EdgeWave
        edgeId={id}
        sourceX={sourceX}
        sourceY={sourceY}
        targetX={targetX}
        targetY={targetY}
        path={edgePath}
        color={WAVE_COLOR}
        baseWidth={EDGE_STROKE_WIDTH}
      />
      <EdgeLabel
        id={id}
        label={typeof label === "string" ? label : undefined}
        x={labelX}
        y={labelY}
        dimmed={dimmed}
      />
    </g>
  );
});
