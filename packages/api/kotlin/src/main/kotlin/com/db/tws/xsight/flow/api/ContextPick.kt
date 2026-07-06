package com.db.tws.xsight.flow.api

import kotlinx.serialization.SerialName
import kotlinx.serialization.Serializable

/**
 * How the host projects a list-valued context payload into the flat
 * string it sends for a [ContextDisplayColumn]: `"first"` — first record
 * only; `"all"` — joined. Documentation for the host-side projection;
 * the editor passes it through and never re-projects.
 *
 * Mirrors the TypeScript `ContextDisplayColumn["pick"]` union
 * (`"first" | "all"`) from `com.db.tws.xsight.flow.api`.
 */
@Serializable
enum class ContextPick {
    @SerialName("first")
    FIRST,

    @SerialName("all")
    ALL,
}
