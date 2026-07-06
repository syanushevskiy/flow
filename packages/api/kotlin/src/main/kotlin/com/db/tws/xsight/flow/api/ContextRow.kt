package com.db.tws.xsight.flow.api

import kotlinx.serialization.Serializable

/**
 * One context's result at one node — a preview row. [values] carries the
 * host-projected display cells as flat strings; only keys declared in the
 * node's [ContextDisplay] columns are ever rendered.
 *
 * Mirrors the TypeScript `ContextRow` from `com.db.tws.xsight.flow.api`.
 */
@Serializable
data class ContextRow(
    /** Opaque host id, echoed back verbatim in `CONTEXT_SELECTED`. */
    val contextId: String,
    /** Human identifier, e.g. `"Payment #4711"`. Falls back to [contextId]. */
    val label: String? = null,
    val status: FlowNodeStatus? = null,
    /** Host-projected display values, keyed by [ContextDisplayColumn.key]. */
    val values: Map<String, String>? = null,
)
