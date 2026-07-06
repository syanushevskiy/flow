package com.db.tws.xsight.flow.api

import kotlinx.serialization.Serializable

/**
 * Reference to the flow that opened the current one. Set by the host when
 * sending a subflow back in response to a `NODE_OPEN_CLICK` event. When
 * present, the editor renders a "← Back to {name}" pill; clicking emits
 * `FLOW_BACK` with `{ flowId }` so the host can restore the parent flow.
 *
 * Mirrors the TypeScript `FlowParent` from `com.db.tws.xsight.flow.api`.
 */
@Serializable
data class FlowParent(
    val name: String,
    val flowId: String,
)
