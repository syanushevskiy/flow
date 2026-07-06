package com.db.tws.xsight.flow.api

import kotlinx.serialization.Serializable

/**
 * One column of a node's [ContextDisplay]: which key of a context row's
 * `values` to render, under what header. [label] falls back to [key].
 *
 * Mirrors the TypeScript `ContextDisplayColumn` from
 * `com.db.tws.xsight.flow.api`.
 */
@Serializable
data class ContextDisplayColumn(
    val key: String,
    val label: String? = null,
    val pick: ContextPick? = null,
)
