package com.db.tws.xsight.flow.api

import kotlinx.serialization.EncodeDefault
import kotlinx.serialization.ExperimentalSerializationApi
import kotlinx.serialization.Serializable
import kotlinx.serialization.json.JsonObject

/**
 * `(x, y)` coordinate pair for a positioned node.
 *
 * Mirrors the TypeScript inline `{ x: number; y: number }` shape used
 * inside `FixedLayoutNode.position`.
 */
@Serializable
data class NodePosition(
    val x: Double,
    val y: Double,
) {
    companion object {
        val ORIGIN = NodePosition(0.0, 0.0)
    }
}

/**
 * Common shape shared by every flow node. Concrete implementations
 * override each `val`; kotlinx.serialization picks up the data-class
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
 * Hierarchy node — children are nested; layout (positions, edges) is
 * derived by the editor from the tree.
 *
 * Mirrors the TypeScript `HierarchyNode` from `com.db.tws.xsight.flow.api`.
 */
@OptIn(ExperimentalSerializationApi::class)
@Serializable
data class HierarchyNode(
    override val id: String,
    override val type: String,
    override val title: String,
    override val status: FlowNodeStatus? = null,
    override val subTitle: String? = null,
    override val description: String? = null,
    @EncodeDefault(EncodeDefault.Mode.ALWAYS)
    override val data: JsonObject = JsonObject(emptyMap()),
    override val actions: List<FlowNodeAction>? = null,
    val children: List<HierarchyNode>? = null,
) : FlowNodeBase

/**
 * Layout node — explicit position; no children.
 *
 * Mirrors the TypeScript `FixedLayoutNode` from `com.db.tws.xsight.flow.api`.
 */
@OptIn(ExperimentalSerializationApi::class)
@Serializable
data class FixedLayoutNode(
    override val id: String,
    override val type: String,
    override val title: String,
    override val status: FlowNodeStatus? = null,
    override val subTitle: String? = null,
    override val description: String? = null,
    @EncodeDefault(EncodeDefault.Mode.ALWAYS)
    override val data: JsonObject = JsonObject(emptyMap()),
    override val actions: List<FlowNodeAction>? = null,
    val position: NodePosition,
) : FlowNodeBase
