package com.db.tws.xsight.flow.api

import kotlinx.serialization.Serializable

/**
 * The canonical wire shape carrying a flow's data and optional editor
 * configuration. Used by the HTTP fetcher (`com.db.tws.xsight.flow.fetch`)
 * and the host→iframe postMessage protocol (where it appears as the
 * `payload` of a `FLOW_DATA` message).
 *
 * Mirrors the TypeScript `FlowDocument` from `com.db.tws.xsight.flow.api`.
 *
 * Use this as the response type for a Ktor route that the
 * `flow-fetch` package will call:
 *
 * ```kotlin
 * routing {
 *     get("/api/flow") {
 *         call.respond(
 *             FlowDocument(
 *                 data = FlowData(
 *                     nodes = listOf(
 *                         FlowNode(id = "a", type = "regular", title = "Start"),
 *                     ),
 *                     edges = emptyList(),
 *                 ),
 *                 config = FlowConfig(darkMode = true),
 *             )
 *         )
 *     }
 * }
 * ```
 */
@Serializable
data class FlowDocument(
    val data: FlowData,
    val config: FlowConfig? = null,
)
