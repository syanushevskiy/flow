import { AnimatedEdge } from "./animated-edge";
import { SuccessEdge } from "./success-edge";
import { RunningEdge } from "./running-edge";
import { FailedEdge } from "./failed-edge";

export { AnimatedEdge } from "./animated-edge";
export { SuccessEdge } from "./success-edge";
export { RunningEdge } from "./running-edge";
export { FailedEdge } from "./failed-edge";
export { EdgeWave, type EdgeWaveProps } from "./edge-wave";
export { EdgeLabel } from "./edge-label";
export { EdgeToolbar, type EdgeToolbarProps } from "./edge-toolbar";
export { edgeAnchorPoint, type FlowPoint } from "./edge-anchor.utils";
export { routedLength } from "./routed-path.utils";

export const edgeTypes = {
  animated: AnimatedEdge,
  success: SuccessEdge,
  running: RunningEdge,
  failed: FailedEdge,
} as const;
