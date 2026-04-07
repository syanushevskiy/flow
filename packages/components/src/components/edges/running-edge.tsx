import { createStatusEdge } from "./create-status-edge";

export const RunningEdge = createStatusEdge({
  color: "var(--color-edge-running)",
  strokeWidth: 2.5,
  strokeDasharray: "8 4",
  animation: "flowRunningDash 0.4s linear infinite",
});
