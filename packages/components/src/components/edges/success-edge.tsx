import { getBezierPath, type EdgeProps } from "@xyflow/react";
import { WaveDot } from "./wave-dot";

const EDGE_COLOR = "var(--color-edge-success)";

export function SuccessEdge({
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
        strokeWidth={2}
        markerEnd={markerEnd}
        style={style}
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
