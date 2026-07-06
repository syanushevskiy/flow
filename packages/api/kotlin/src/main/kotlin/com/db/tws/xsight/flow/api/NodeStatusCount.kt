package com.db.tws.xsight.flow.api

import kotlinx.serialization.Serializable

/**
 * Aggregated count of contexts in one status at one node, computed by
 * the host over the FULL population. Authoritative by contract: the
 * editor renders counts and never sums preview rows into them.
 *
 * Mirrors the TypeScript `NodeStatusCount` from `com.db.tws.xsight.flow.api`.
 */
@Serializable
data class NodeStatusCount(
    val status: FlowNodeStatus,
    val count: Int,
)
