package com.db.tws.xsight.flow.api

import kotlinx.serialization.Serializable

/**
 * One full execution snapshot for the whole flow — the payload of a
 * standalone `EXECUTION_STATE` message and of the atomic
 * [FlowDocument.execution] passenger.
 *
 * Snapshot-replace semantics: every message describes the complete
 * current execution state; a nodeId absent from [nodes] means "no
 * execution state at that node". There is no delta protocol — snapshots
 * are idempotent and drop-tolerant.
 *
 * Mirrors the TypeScript `ExecutionState` from `com.db.tws.xsight.flow.api`.
 */
@Serializable
data class ExecutionState(
    /**
     * Identity of the [FlowDocument] this snapshot was computed for —
     * must echo that document's `revision`. Standalone snapshots whose
     * revision does not match the loaded document are dropped by the
     * editor. Ignored when riding inside a [FlowDocument] as the
     * `execution` passenger — that binding is already atomic.
     */
    val revision: String,
    /** Per-node snapshots, keyed by node id. */
    val nodes: Map<String, NodeExecution>,
    val focus: ExecutionFocus? = null,
)
