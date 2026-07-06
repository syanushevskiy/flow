import type { ExecutionState } from "com.db.tws.xsight.flow.api";
import { sanitizeExecutionState } from "com.db.tws.xsight.flow.core";
import { flowState } from "../flow.store";
import { applyExecutionState } from "../execution.store";

/**
 * Ingest path for standalone `EXECUTION_STATE` messages.
 *
 * Coalesces bursts: the latest snapshot wins and is applied at most once
 * per animation frame, so a host ticking faster than the display can't
 * melt the canvas — snapshot-replace semantics make dropping intermediate
 * frames lossless (each snapshot is the complete current state).
 *
 * This path never touches `flowState`, the render gate, or the layout
 * pipeline: an execution tick is pure paint by construction.
 */
let pendingSnapshot: ExecutionState | null = null;
let frameScheduled = false;

const scheduleFrame: (cb: () => void) => void =
  typeof requestAnimationFrame === "function"
    ? (cb) => void requestAnimationFrame(cb)
    : (cb) => void setTimeout(cb, 16);

export function syncExecutionState(state: ExecutionState): void {
  pendingSnapshot = state;
  if (frameScheduled) return;
  frameScheduled = true;
  scheduleFrame(() => {
    frameScheduled = false;
    flushExecutionState();
  });
}

/**
 * Applies the held snapshot now (sanitize → gated apply). Runs on the
 * scheduled frame; exported so tests can drive the pipeline
 * deterministically without waiting on rAF.
 */
export function flushExecutionState(): void {
  const snapshot = pendingSnapshot;
  pendingSnapshot = null;
  if (!snapshot) return;
  const sanitized = sanitizeExecutionState(
    snapshot,
    flowState.nodes.map((node) => node.id),
    flowState.edges.map((edge) => edge.id),
  );
  applyExecutionState(sanitized);
}
