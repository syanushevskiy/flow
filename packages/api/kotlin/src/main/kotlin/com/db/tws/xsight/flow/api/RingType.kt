package com.db.tws.xsight.flow.api

import kotlinx.serialization.SerialName
import kotlinx.serialization.Serializable

/**
 * Ring placement type: `"outer"` (default gap) or `"inset"` (hugs the
 * node border).
 *
 * Mirrors the TypeScript `RingType` from `com.db.tws.xsight.flow.api`.
 */
@Serializable
enum class RingType {
    @SerialName("outer")
    OUTER,

    @SerialName("inset")
    INSET,
}
