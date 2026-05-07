package com.db.tws.xsight.flow.api

import kotlinx.serialization.SerialName
import kotlinx.serialization.Serializable

/**
 * Authoring shape — editor derives positions, edges, and viewport from
 * the tree.
 *
 * `kind` is fixed as `"hierarchy"` on the wire. Mirrors the TypeScript
 * `HierarchyFlowData` from `com.db.tws.xsight.flow.api`.
 */
@Serializable
@SerialName("hierarchy")
data class HierarchyFlowData(
    val nodes: List<HierarchyNode>,
    val edges: List<FlowEdge>? = null,
    val viewport: Viewport? = null,
    val mode: FlowMode? = null,
) : FlowData
