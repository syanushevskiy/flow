package com.db.tws.xsight.flow.api

import kotlinx.serialization.Serializable

/**
 * Common shape shared by every flow node. The concrete [FlowNode] data
 * class overrides each `val`; kotlinx.serialization picks up the data-class
 * properties and never sees this interface, so it does not need
 * `@Serializable`.
 *
 * Mirrors the TypeScript `FlowNodeBase` from `com.db.tws.xsight.flow.api`.
 */
interface FlowNodeBase {
    val id: String
    val type: String
    val title: String
    val status: FlowNodeStatus?
    val subTitle: String?
    val description: String?

    /** Host-recognised id of the subflow this node opens (subflow nodes only). */
    val subflowId: String?

    /** rjsf form definition for this node's structured properties; the appendix is derived from it. */
    val form: NodeForm?

    /** Declares which execution-context values this node's preview renders. */
    val contextDisplay: ContextDisplay?

    val actions: List<FlowNodeAction>?
}

/**
 * Flow node — a flat authoring node with no position and no children. The
 * editor derives layout (positions) from the explicit edges; the host never
 * supplies coordinates. Display fields come from the top-level properties and
 * the appendix from [form].
 *
 * Mirrors the TypeScript `FlowNode` from `com.db.tws.xsight.flow.api`.
 */
@Serializable
data class FlowNode(
    override val id: String,
    override val type: String,
    override val title: String,
    override val status: FlowNodeStatus? = null,
    override val subTitle: String? = null,
    override val description: String? = null,
    override val subflowId: String? = null,
    override val form: NodeForm? = null,
    override val contextDisplay: ContextDisplay? = null,
    override val actions: List<FlowNodeAction>? = null,
) : FlowNodeBase
