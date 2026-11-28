import { memo } from "react";
import type { EdgeProps } from "@xyflow/react";
import type { EdgeRoutingData } from "com.db.tws.xsight.flow.api";
import { EdgeWave } from "./edge-wave";
import { EdgeLabel } from "./edge-label";
import { useStatusEdge } from "./hooks/use-status-edge";

interface StatusEdgeConfig {
  color: string;
  strokeWidth: number;
  strokeDasharray?: string;
  /**
   * Tailwind animation utility for marching dashes, e.g.
   * `animate-[flowRunningDash_0.4s_linear_infinite] motion-reduce:animate-none`.
   * Applied only while the canvas is animating; include the
   * `motion-reduce:` variant so reduced motion stills it too.
   */
  animationClass?: string;
}

/**
 * Factory that returns a React Flow–compatible edge component preset
 * with the given visual style. The returned edge:
 *  - Renders its `<path>` along whatever routing ELK produced.
 *  - Carries the progress wave ({@link EdgeWave}) in its own colour,
 *    but **only when** this edge sits on a running path — the timing
 *    comes from `ProgressWaveContext.edgeWave` (derived from the graph
 *    by `deriveProgressWave`), never from `edge.data`.
 */
export function createStatusEdge(config: StatusEdgeConfig) {
  return memo(function StatusEdge({
    id,
    sourceX,
    sourceY,
    targetX,
    targetY,
    sourcePosition,
    targetPosition,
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
      // `data-dimmed` (not just opacity): focus-mode dimming must be a
      // queryable attribute for E2E and manual QA assertions.
      <g data-dimmed={dimmed || undefined} className={dimmed ? "opacity-25" : undefined}>
        <path
          id={id}
          d={edgePath}
          fill="none"
          stroke={config.color}
          strokeWidth={config.strokeWidth}
          markerEnd={markerEnd}
          strokeDasharray={config.strokeDasharray}
          // The dashes march only while the canvas is animating; the dash
          // pattern itself stays, so the edge still reads as its status.
          className={animated ? config.animationClass : undefined}
        />
        <EdgeWave
          edgeId={id}
          sourceX={sourceX}
          sourceY={sourceY}
          targetX={targetX}
          targetY={targetY}
          path={edgePath}
          color={config.color}
          baseWidth={config.strokeWidth}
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
}
