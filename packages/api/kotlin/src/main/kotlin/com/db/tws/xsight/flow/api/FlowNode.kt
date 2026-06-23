package com.db.tws.xsight.flow.api

import kotlinx.serialization.EncodeDefault
import kotlinx.serialization.ExperimentalSerializationApi
import kotlinx.serialization.Serializable
import kotlinx.serialization.json.JsonObject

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
    val data: JsonObject
    val actions: List<FlowNodeAction>?
}

/**
 * Flow node — a flat authoring node with no position and no children. The
 * editor derives layout (positions) from the explicit edges; the host never
 * supplies coordinates.
 *
 * Mirrors the TypeScript `FlowNode` from `com.db.tws.xsight.flow.api`.
 */
@OptIn(ExperimentalSerializationApi::class)
@Serializable
data class FlowNode(
    override val id: String,
    override val type: String,
    override val title: String,
    override val status: FlowNodeStatus? = null,
    override val subTitle: String? = null,
    override val description: String? = null,
    @EncodeDefault(EncodeDefault.Mode.ALWAYS)
    override val data: JsonObject = JsonObject(emptyMap()),
    override val actions: List<FlowNodeAction>? = null,
) : FlowNodeBase
