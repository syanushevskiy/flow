import { getBezierPath, type EdgeProps } from "@xyflow/react";
import { WaveDot } from "./wave-dot";

const EDGE_COLOR = "var(--color-edge-running)";

export function RunningEdge({
  id,
  sourceX,
  sourceY,
  targetX,
  targetY,
  sourcePosition,
  targetPosition,
  style,
  markerEnd,
  data,
}: EdgeProps) {
  const [edgePath] = getBezierPath({
    sourceX,
    sourceY,
    sourcePosition,
    targetX,
    targetY,
    targetPosition,
  });

  const hasWave =
    data &&
    typeof data.waveOffset === "number" &&
    typeof data.waveSegment === "number" &&
    typeof data.waveCycle === "number";

  return (
    <g>
      <path
        id={id}
        d={edgePath}
        fill="none"
        stroke={EDGE_COLOR}
        strokeWidth={2.5}
        strokeDasharray="8 4"
        markerEnd={markerEnd}
        style={{
          ...style,
          animation: "flowRunningDash 0.4s linear infinite",
        }}
      />
      {hasWave && (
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
}
