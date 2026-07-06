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
    /**
     * Parent-flow reference for subflow loads — drives the editor's
     * back-to-parent pill. Document-level navigation metadata, not a UI
     * preference (see the TS contract's `FlowParent`).
     */
    val parent: FlowParent? = null,
    /**
     * Host-defined identity of this document version. Standalone
     * `EXECUTION_STATE` messages must echo it (see [ExecutionState.revision]);
     * documents without a revision never receive standalone execution
     * updates — only the atomic [execution] passenger.
     */
    val revision: String? = null,
    /**
     * Optional execution snapshot delivered atomically with the document —
     * one message, no first-paint race. Subsequent ticks should arrive as
     * standalone `EXECUTION_STATE` messages, not document re-pushes.
     */
    val execution: ExecutionState? = null,
)
