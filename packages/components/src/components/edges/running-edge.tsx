import { createStatusEdge } from "./create-status-edge";

export const RunningEdge = createStatusEdge({
  color: "var(--color-edge-running)",
  strokeWidth: 2.5,
  strokeDasharray: "8 4",
  animationClass: "animate-[flowRunningDash_0.4s_linear_infinite] motion-reduce:animate-none",
});
