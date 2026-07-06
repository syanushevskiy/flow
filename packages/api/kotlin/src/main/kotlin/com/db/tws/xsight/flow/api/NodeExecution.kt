package com.db.tws.xsight.flow.api

import kotlinx.serialization.Serializable

/**
 * Execution snapshot for a single node. Aggregate snapshots carry
 * [counts] (population breakdown; `sum(counts[].count)` is the number of
 * contexts that reached the node) and [preview] (first-N truncated
 * sample). Focused snapshots ([ExecutionState.focus] present) carry the
 * focused context's single [status] instead.
 *
 * Mirrors the TypeScript `NodeExecution` from `com.db.tws.xsight.flow.api`.
 */
@Serializable
data class NodeExecution(
    val status: FlowNodeStatus? = null,
    val counts: List<NodeStatusCount>? = null,
    /** Truncated sample — first N rows, host-ordered (failures first recommended). */
    val preview: List<ContextRow>? = null,
)
