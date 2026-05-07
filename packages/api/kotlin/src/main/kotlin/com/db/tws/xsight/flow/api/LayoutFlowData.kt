package com.db.tws.xsight.flow.api

import kotlinx.serialization.SerialName
import kotlinx.serialization.Serializable

/**
 * Exact shape — positioned nodes and explicit edges.
 *
 * `kind` is fixed as `"layout"` on the wire. Mirrors the TypeScript
 * `LayoutFlowData` from `com.db.tws.xsight.flow.api`.
 */
@Serializable
@SerialName("layout")
data class LayoutFlowData(
    val nodes: List<FixedLayoutNode>,
    val edges: List<FlowEdge>? = null,
    val viewport: Viewport? = null,
    val mode: FlowMode? = null,
) : FlowData
