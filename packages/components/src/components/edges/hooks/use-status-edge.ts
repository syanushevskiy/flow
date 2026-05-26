import { type GetBezierPathParams } from "@xyflow/react";
import type { EdgeRoutingData } from "com.db.tws.xsight.flow.api";
import { useElkRoutedPath } from "./use-elk-routed-path";

interface UseStatusEdgeParams extends GetBezierPathParams {
  routing?: EdgeRoutingData;
}

export function useStatusEdge(params: UseStatusEdgeParams) {
  return useElkRoutedPath(params);
}
