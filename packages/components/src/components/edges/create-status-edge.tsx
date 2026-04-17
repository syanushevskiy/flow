import type { EdgeProps } from "@xyflow/react";
import { WaveDot } from "./wave-dot";
import { useStatusEdge, useWaveCheck } from "./hooks/use-status-edge";

interface StatusEdgeConfig {
  color: string;
  strokeWidth: number;
  strokeDasharray?: string;
  animation?: string;
}

export function createStatusEdge(config: StatusEdgeConfig) {
  return function StatusEdge({
    id,
    sourceX,
    sourceY,
    targetX,
    targetY,
    sourcePosition,
    targetPosition,
    markerEnd,
    data,
  }: EdgeProps) {
    const { edgePath } = useStatusEdge({
      sourceX,
      sourceY,
      sourcePosition,
      targetX,
      targetY,
      targetPosition,
    });
    const hasWave = useWaveCheck(data);

    return (
      <g>
        <path
          id={id}
          d={edgePath}
          fill="none"
          stroke={config.color}
          strokeWidth={config.strokeWidth}
          markerEnd={markerEnd}
          strokeDasharray={config.strokeDasharray}
          style={config.animation ? { animation: config.animation } : undefined}
        />
        {hasWave && data && (
          <WaveDot
            path={edgePath}
            waveOffset={data.waveOffset as number}
            waveSegment={data.waveSegment as number}
            waveCycle={data.waveCycle as number}
            tailCount={data.tailCount as number | undefined}
          />
        )}
      </g>
    );
  };
}
