import { getBezierPath, type GetBezierPathParams } from "@xyflow/react";

export function useStatusEdge(params: GetBezierPathParams) {
  const [edgePath] = getBezierPath(params);

  return { edgePath };
}

export function useWaveCheck(data: Record<string, unknown> | undefined): boolean {
  return !!(
    data &&
    typeof data.waveOffset === "number" &&
    typeof data.waveSegment === "number" &&
    typeof data.waveCycle === "number"
  );
}
