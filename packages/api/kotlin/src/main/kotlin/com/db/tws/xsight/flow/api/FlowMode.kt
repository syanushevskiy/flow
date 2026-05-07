package com.db.tws.xsight.flow.api

import kotlinx.serialization.SerialName
import kotlinx.serialization.Serializable

/**
 * Operating mode that determines which action buttons a flow (and every
 * node within it) exposes.
 *
 * Mirrors the TypeScript `FlowMode` type from `com.db.tws.xsight.flow.api`.
 */
@Serializable
enum class FlowMode {
    @SerialName("read")
    READ,

    @SerialName("edit")
    EDIT,

    @SerialName("submit")
    SUBMIT,
}
