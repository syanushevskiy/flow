package com.db.tws.xsight.flow.api

import kotlinx.serialization.Serializable
import kotlinx.serialization.json.JsonObject

/**
 * Editor configuration. All fields optional; the editor falls back to its
 * own defaults when absent.
 *
 * Mirrors the TypeScript `FlowConfig` from `com.db.tws.xsight.flow.api`.
 */
@Serializable
data class FlowConfig(
    val theme: String? = null,
    /** When `true`, the editor renders in dark mode. */
    val darkMode: Boolean? = null,
    /** Global ring placement type applied to all status ring nodes. */
    val ringType: RingType? = null,
    val readOnly: Boolean? = null,
    /**
     * Free-form toolbar configuration. Keys are forward-compatible —
     * unknown keys are tolerated so the editor and host can evolve
     * independently.
     */
    val toolbar: JsonObject? = null,
) {
    companion object {
        val DEFAULT = FlowConfig()
    }
}
