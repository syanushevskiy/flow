package com.db.tws.xsight.flow.api

import kotlinx.serialization.Serializable
import kotlinx.serialization.json.JsonObject

/**
 * rjsf form definition for a node's structured properties. `schema` is the
 * JSON Schema for the properties; `uiSchema` carries rjsf rendering hints.
 * Both are free-form JSON objects here — the rjsf contract is owned by the
 * `@rjsf/utils` types on the TypeScript side and not re-modelled in Kotlin.
 *
 * Mirrors the TypeScript `NodeForm` from `com.db.tws.xsight.flow.api`.
 */
@Serializable
data class NodeForm(
    val schema: JsonObject,
    val uiSchema: JsonObject? = null,
)
