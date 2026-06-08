import { memo } from "react";
import { BaseEdge, type EdgeProps } from "@xyflow/react";
import type { EdgeRoutingData } from "com.db.tws.xsight.flow.api";
import { useElkRoutedPath } from "./hooks/use-elk-routed-path";
import { EdgeLabel } from "./edge-label";
import { useFlowRenderPrefs } from "../flow-render-prefs-context";

// Dash + marching-ants animation as Tailwind arbitrary utilities (the
// `flowEdgeDash` keyframes live in globals.css). The perpetual dash
// animation repaints `stroke-dasharray` every frame on EVERY default edge,
// which is the dominant idle paint cost on large flows — so it's gated
// behind `cometAnimation` (the same knob that suppresses comets/ring
// waves). Off → static dashed edge, no repaint. `style` stays the React
// Flow passthrough for the computed/selection stroke.
const STATIC_EDGE_CLASS = "[stroke-dasharray:5_5]";
const ANIMATED_EDGE_CLASS = `${STATIC_EDGE_CLASS} animate-[flowEdgeDash_0.5s_linear_infinite]`;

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
  const { cometAnimation } = useFlowRenderPrefs();
  const { edgePath, labelX, labelY } = useElkRoutedPath({
    sourceX,
    sourceY,
    sourcePosition,
    targetX,
    targetY,
    targetPosition,
    routing: (data as { routing?: EdgeRoutingData } | undefined)?.routing,
  });

  return (
    <>
      <BaseEdge
        id={id}
        path={edgePath}
        markerEnd={markerEnd}
        className={cometAnimation ? ANIMATED_EDGE_CLASS : STATIC_EDGE_CLASS}
        style={style}
      />
      <EdgeLabel
        id={id}
        label={typeof label === "string" ? label : undefined}
        x={labelX}
        y={labelY}
      />
    </>
  );
});
