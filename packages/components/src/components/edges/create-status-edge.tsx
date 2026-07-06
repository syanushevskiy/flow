import { memo } from "react";
import type { EdgeProps } from "@xyflow/react";
import type { EdgeRoutingData } from "com.db.tws.xsight.flow.api";
import { WaveDot } from "./wave-dot";
import { EdgeLabel } from "./edge-label";
import { useStatusEdge } from "./hooks/use-status-edge";
import { useProgressWaveContext } from "../progress-wave-context";

interface StatusEdgeConfig {
  color: string;
  strokeWidth: number;
  strokeDasharray?: string;
  /** Tailwind animation utility (e.g. `animate-[flowRunningDash_0.4s_linear_infinite]`). */
  animationClass?: string;
}

/**
 * Factory that returns a React Flow–compatible edge component preset
 * with the given visual style. The returned edge:
 *  - Renders its `<path>` along whatever routing ELK produced.
 *  - Optionally overlays a `<WaveDot>` comet, but **only when** this
 *    edge sits on a running path — the timing comes from
 *    `ProgressWaveContext.edgeWave` (derived from the graph by
 *    `deriveProgressWave`), never from `edge.data`. Hosts no longer
 *    author `waveOffset` / `waveSegment` / `waveCycle` on wire data.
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
    const { edgePath, labelX, labelY } = useStatusEdge({
      sourceX,
      sourceY,
      sourcePosition,
      targetX,
      targetY,
      targetPosition,
      routing: bag?.routing,
    });
    const wave = useProgressWaveContext().edgeWave.get(id);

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
          className={config.animationClass}
        />
        {wave && (
          <WaveDot
            path={edgePath}
            waveOffset={wave.offset}
            waveSegment={wave.segment}
            waveCycle={wave.cycle}
            tailCount={wave.tailCount}
          />
        )}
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
