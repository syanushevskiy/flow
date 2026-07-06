import { proxy } from "valtio";
import type { ExecutionFocus, ExecutionState, NodeExecution } from "com.db.tws.xsight.flow.api";

/**
 * Live execution overlay — per-node run state painted over the loaded
 * document. Deliberately a separate store from `flowState`: execution
 * ticks arrive every second during a live run, and writing them into the
 * flow nodes would bust `use-flow-canvas`'s per-node render cache (full
 * canvas repaint per tick) and re-enter the ELK layout path. This store
 * changes → paint changes; `flowState` and layout never move.
 *
 * Because execution state never enters `flowState`, it also never reaches
 * the save/echo path — "strip execution on save" holds structurally.
 */
export interface ExecutionSliceState {
  /**
   * `revision` of the currently loaded FlowDocument (null when the host
   * didn't supply one). Standalone EXECUTION_STATE snapshots must echo it;
   * mismatches are dropped — nodeIds collide across parent flows and
   * subflows, so a stale overlay would otherwise paint the wrong graph
   * with confident numbers.
   */
  docRevision: string | null;
  /** Per-node execution snapshots. Snapshot-replace: absent id = cleared. */
  nodes: Record<string, NodeExecution>;
  /** Present while the host has the flow focused on a single context. */
  focus: ExecutionFocus | null;
  /**
   * contextId of the most recent CONTEXT_SELECTED still awaiting its
   * focused snapshot. A focused snapshot echoing a *different* contextId
   * is a stale in-flight answer to a superseded selection — dropped, so
   * rapid re-focus can't flash the wrong context. Aggregate snapshots
   * (no focus) keep ticking through and do NOT clear the pending marker.
   */
  pendingFocusContextId: string | null;
}

export const executionState = proxy<ExecutionSliceState>({
  docRevision: null,
  nodes: {},
  focus: null,
  pendingFocusContextId: null,
});

/** Set on every FLOW_DATA load, from `FlowDocument.revision`. */
export function setExecutionDocRevision(revision: string | null): void {
  executionState.docRevision = revision;
}

/** Marks a CONTEXT_SELECTED as awaiting its focused snapshot. */
export function setPendingFocus(contextId: string): void {
  executionState.pendingFocusContextId = contextId;
}

/**
 * Abandons the outstanding CONTEXT_SELECTED, if any. Called when the user
 * clicks "back to all contexts": the pending marker only exists to drop
 * stale answers to superseded *selections* — after an explicit back, a
 * dangling marker from an unanswered selection would wrongly drop the next
 * host-initiated focused snapshot.
 */
export function clearPendingFocus(): void {
  executionState.pendingFocusContextId = null;
}

/**
 * Clears the overlay. Called on every FLOW_DATA that arrives without an
 * `execution` passenger — navigation resets, nothing is inherited across
 * documents (`docRevision` is reset separately by `syncFromIframe`).
 */
export function clearExecution(): void {
  executionState.nodes = {};
  executionState.focus = null;
  executionState.pendingFocusContextId = null;
}

/** Structural equality for one node's slice — small objects, boring check. */
function sameNodeExecution(a: NodeExecution, b: NodeExecution): boolean {
  return JSON.stringify(a) === JSON.stringify(b);
}

/**
 * Applies one (already sanitized) execution snapshot. Returns `false` when
 * the snapshot was dropped by a gate.
 *
 * Gates, in order:
 *  1. **Revision echo** (standalone messages only — the FLOW_DATA
 *     passenger is atomically bound to its document and skips this):
 *     no document revision → drop; mismatched echo → drop.
 *  2. **Focus echo**: a focused snapshot answering a superseded selection
 *     (`focus.contextId !== pendingFocusContextId`) → drop.
 *
 * Application is **snapshot-replace with per-node reference reuse**: the
 * whole `nodes` record is replaced (absent id = cleared), but a node whose
 * slice is structurally unchanged keeps its previous object — so the
 * canvas's per-node cache holds and a tick re-renders O(changed nodes),
 * not O(all nodes). If nothing changed at all, the record isn't even
 * reassigned (no snapshot churn for idle subscribers).
 */
export function applyExecutionState(
  state: ExecutionState,
  opts?: { fromPassenger?: boolean },
): boolean {
  if (!opts?.fromPassenger) {
    if (executionState.docRevision === null) {
      console.warn(
        "[Flow] EXECUTION_STATE dropped: the loaded document has no revision. " +
          "Set FlowDocument.revision to receive standalone execution updates.",
      );
      return false;
    }
    if (state.revision !== executionState.docRevision) {
      console.warn(
        `[Flow] EXECUTION_STATE dropped: revision "${state.revision}" does not match ` +
          `the loaded document ("${executionState.docRevision}") — stale or foreign snapshot.`,
      );
      return false;
    }
  }

  const pending = executionState.pendingFocusContextId;
  const focus = state.focus ?? null;
  if (focus && pending !== null && focus.contextId !== pending) {
    console.warn(
      `[Flow] Focused EXECUTION_STATE for "${focus.contextId}" dropped: ` +
        `selection has moved on to "${pending}".`,
    );
    return false;
  }
  if (focus && pending !== null && focus.contextId === pending) {
    executionState.pendingFocusContextId = null;
  }

  const prev = executionState.nodes;
  const next: Record<string, NodeExecution> = {};
  let changed = false;
  for (const [id, nodeExecution] of Object.entries(state.nodes)) {
    const existing = prev[id];
    if (existing !== undefined && sameNodeExecution(existing, nodeExecution)) {
      next[id] = existing;
    } else {
      next[id] = nodeExecution;
      changed = true;
    }
  }
  if (changed || Object.keys(prev).length !== Object.keys(next).length) {
    executionState.nodes = next;
  }

  const prevFocus = executionState.focus;
  const focusChanged =
    (prevFocus === null) !== (focus === null) ||
    (prevFocus !== null && focus !== null && JSON.stringify(prevFocus) !== JSON.stringify(focus));
  if (focusChanged) {
    executionState.focus = focus;
  }
  return true;
}

/** Full reset (editor unmount / tests). */
export function resetExecution(): void {
  executionState.docRevision = null;
  clearExecution();
}
