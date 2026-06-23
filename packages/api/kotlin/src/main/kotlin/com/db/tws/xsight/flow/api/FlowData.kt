package com.db.tws.xsight.flow.api

import kotlinx.serialization.Serializable

/**
 * Payload sent from the host to the editor describing a flow.
 *
 * A flow is a flat graph: a list of [nodes] and the [edges] between them.
 * The editor derives every node's position from those edges via its layout
 * engine (ELK) on load — hosts never supply coordinates, and there is no
 * nesting. [edges] is required (a single-node flow passes an empty list);
 * [viewport] and [mode] are optional. [mode] is `"read"` / `"edit"` /
 * `"submit"` and controls which action buttons the editor renders.
 *
 * Mirrors the TypeScript `interface FlowData` from `com.db.tws.xsight.flow.api`.
 */
@Serializable
data class FlowData(
    val nodes: List<FlowNode>,
    val edges: List<FlowEdge>,
    val viewport: Viewport? = null,
    val mode: FlowMode? = null,
)
