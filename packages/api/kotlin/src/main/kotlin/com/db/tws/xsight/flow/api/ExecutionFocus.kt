package com.db.tws.xsight.flow.api

import kotlinx.serialization.Serializable

/**
 * Present when the host has focused the flow on a single context (in
 * response to `CONTEXT_SELECTED`). [traversedEdgeIds] lists the edges
 * this context actually took — explicit rather than derived, because with
 * multiple routes between two reached nodes an endpoint-derived highlight
 * would light edges the context never traversed.
 *
 * Mirrors the TypeScript `ExecutionFocus` from `com.db.tws.xsight.flow.api`.
 */
@Serializable
data class ExecutionFocus(
    /** Echo of the `CONTEXT_SELECTED` contextId this snapshot answers. */
    val contextId: String,
    /** Human label for the "Viewing …" pill, e.g. `"Payment #4711"`. */
    val label: String,
    val traversedEdgeIds: List<String>,
)
