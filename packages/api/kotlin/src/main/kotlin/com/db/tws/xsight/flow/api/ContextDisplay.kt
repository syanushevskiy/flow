package com.db.tws.xsight.flow.api

import kotlinx.serialization.Serializable

/**
 * Authored, design-time declaration of which context-payload values a
 * node's execution preview shows — the declaration gate: a
 * [ContextRow.values] key not listed here is never rendered (nothing
 * undeclared reaches the canvas, same doctrine as `form`). Lives on the
 * node because it is authored configuration, unlike the runtime
 * [ExecutionState] overlay which never enters the document.
 *
 * Mirrors the TypeScript `ContextDisplay` from `com.db.tws.xsight.flow.api`.
 */
@Serializable
data class ContextDisplay(
    val columns: List<ContextDisplayColumn>,
)
