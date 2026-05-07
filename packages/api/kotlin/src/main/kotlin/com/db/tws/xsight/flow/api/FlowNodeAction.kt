package com.db.tws.xsight.flow.api

import kotlinx.serialization.Serializable

/**
 * A single action button that the host can attach to a flow node.
 *
 * Mirrors the TypeScript `FlowNodeAction` from `com.db.tws.xsight.flow.api`.
 */
@Serializable
data class FlowNodeAction(
    /** Identifier sent back to the host when the action is clicked. */
    val actionId: String,
    /** Button label text. */
    val label: String,
    /** Optional icon name (maps to a lucide-react icon in the editor). */
    val icon: String? = null,
)
