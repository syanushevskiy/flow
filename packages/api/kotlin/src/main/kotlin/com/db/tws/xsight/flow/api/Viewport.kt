package com.db.tws.xsight.flow.api

import kotlinx.serialization.Serializable

/**
 * Pan/zoom viewport for the flow canvas.
 *
 * Mirrors the TypeScript `Viewport` from `com.db.tws.xsight.flow.api`.
 */
@Serializable
data class Viewport(
    val x: Double,
    val y: Double,
    val zoom: Double,
)
