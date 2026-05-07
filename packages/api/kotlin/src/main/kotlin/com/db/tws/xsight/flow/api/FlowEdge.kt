package com.db.tws.xsight.flow.api

import kotlinx.serialization.Serializable
import kotlinx.serialization.json.JsonObject

/**
 * Connection between two nodes in a flow.
 *
 * Mirrors the TypeScript `FlowEdge` from `com.db.tws.xsight.flow.api`.
 */
@Serializable
data class FlowEdge(
    val id: String,
    val source: String,
    val target: String,
    val type: String? = null,
    /** Free-form per-edge metadata. */
    val data: JsonObject? = null,
)
