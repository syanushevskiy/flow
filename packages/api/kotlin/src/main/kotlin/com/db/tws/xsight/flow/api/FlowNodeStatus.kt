package com.db.tws.xsight.flow.api

import kotlinx.serialization.Serializable

/**
 * Free-form node status string.
 *
 * Wraps a plain `String` as a `@JvmInline value class` so the wire
 * shape is unchanged (the JSON value is the raw string) but call sites
 * get type-safe constants and IDE autocomplete. Common values are
 * exposed via the companion ([SUCCESS], [RUNNING], [FAILED]); any other
 * string is allowed — drives the inline status badge label.
 *
 * Mirrors the TypeScript `FlowNodeBaseStatus = "success" | "running" | "failed" | string`.
 */
@JvmInline
@Serializable
value class FlowNodeStatus(val value: String) {
    companion object {
        val SUCCESS = FlowNodeStatus("success")
        val RUNNING = FlowNodeStatus("running")
        val FAILED = FlowNodeStatus("failed")
    }
}
