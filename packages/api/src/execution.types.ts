import type { FlowNodeBaseStatus } from "./flow-node.types";

/**
 * Execution-context overlay contract.
 *
 * A running flow fans data out into multiple "contexts" (e.g. one payment
 * out of a returned list), each traversing the graph independently with its
 * own per-node result. This state changes every tick of a live run, so it is
 * deliberately **not** part of {@link FlowData}: the document stays
 * design-time (nodes, edges, forms) and execution state arrives as a
 * separate `EXECUTION_STATE` message painted over the already-laid-out
 * graph — no re-layout, no canvas blink. It also never round-trips back to
 * the host on save, structurally: what isn't in the document can't be
 * echoed.
 */

/**
 * Aggregated count of contexts in one status at one node, computed by the
 * host over the FULL population. Authoritative by contract: the editor
 * renders counts and never sums preview rows into them — the preview is a
 * truncated sample, so a client-side aggregate would lie.
 */
export interface NodeStatusCount {
  status: FlowNodeBaseStatus;
  count: number;
}

/**
 * One context's result at one node — a preview row. `values` carries the
 * host-projected display cells as flat strings; only keys declared in the
 * node's {@link ContextDisplay} columns are ever rendered (undeclared keys
 * are ignored by the renderer, keeping free-form data off the canvas).
 */
export interface ContextRow {
  /** Opaque host id, echoed back verbatim in `CONTEXT_SELECTED`. */
  contextId: string;
  /** Human identifier, e.g. `"Payment #4711"`. Falls back to `contextId`. */
  label?: string;
  status?: FlowNodeBaseStatus;
  /** Host-projected display values, keyed by `ContextDisplay` column key. */
  values?: Record<string, string>;
}

/**
 * Execution snapshot for a single node.
 *
 * Exactly one of two regimes per snapshot:
 *  - **Aggregate** (no focus): `counts` carries the population breakdown,
 *    `preview` the first few rows. `sum(counts[].count)` is the number of
 *    contexts that reached this node — there is no separate total field.
 *  - **Focused** (`ExecutionState.focus` present): `status` carries the
 *    focused context's single result at this node; `counts`/`preview` are
 *    typically absent.
 */
export interface NodeExecution {
  status?: FlowNodeBaseStatus;
  counts?: NodeStatusCount[];
  /** Truncated sample — first N rows, host-ordered (failures first recommended). */
  preview?: ContextRow[];
}

/**
 * Present when the host has focused the flow on a single context (in
 * response to `CONTEXT_SELECTED`). `traversedEdgeIds` lists the edges this
 * context actually took — the editor dims every other edge and every node
 * absent from `nodes`. Explicit rather than derived: with multiple routes
 * between two reached nodes, endpoint-derived dimming would light edges the
 * context never traversed.
 */
export interface ExecutionFocus {
  /** Echo of the `CONTEXT_SELECTED` contextId this snapshot answers. */
  contextId: string;
  /** Human label for the "Viewing …" pill, e.g. `"Payment #4711"`. */
  label: string;
  traversedEdgeIds: string[];
}

/**
 * One full execution snapshot for the whole flow.
 *
 * **Snapshot-replace semantics**: every message describes the complete
 * current execution state. A nodeId absent from `nodes` means "no execution
 * state at that node" — the editor clears it. There is no delta protocol:
 * snapshots are idempotent and drop-tolerant (a lost message is healed by
 * the next one). The editor coalesces bursts — latest snapshot wins, applied
 * at most once per animation frame.
 */
export interface ExecutionState {
  /**
   * Identity of the {@link FlowDocument} this snapshot was computed for —
   * must echo that document's `revision`. Standalone `EXECUTION_STATE`
   * messages whose revision does not match the currently loaded document
   * are dropped with a warning (nodeIds collide across parent flows and
   * subflows, so a stale overlay would otherwise paint the wrong graph).
   * Ignored when the snapshot rides inside a `FlowDocument` as the
   * `execution` passenger — that binding is already atomic.
   */
  revision: string;
  /** Per-node snapshots, keyed by node id. */
  nodes: Record<string, NodeExecution>;
  focus?: ExecutionFocus;
}
