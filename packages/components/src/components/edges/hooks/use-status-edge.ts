import { type GetBezierPathParams } from "@xyflow/react";
import type { EdgeRoutingData } from "com.db.tws.xsight.flow.api";
import { useElkRoutedPath } from "./use-elk-routed-path";

interface UseStatusEdgeParams extends GetBezierPathParams {
  routing?: EdgeRoutingData;
}

export function useStatusEdge(params: UseStatusEdgeParams) {
  return useElkRoutedPath(params);
}

export function useWaveCheck(data: Record<string, unknown> | undefined): boolean {
  return !!(
    data &&
    typeof data.waveOffset === "number" &&
    typeof data.waveSegment === "number" &&
    typeof data.waveCycle === "number"
  );
}
