package com.db.tws.xsight.flow.api

import kotlinx.serialization.ExperimentalSerializationApi
import kotlinx.serialization.Serializable
import kotlinx.serialization.json.JsonClassDiscriminator

/**
 * Payload sent from the host to the editor describing a flow.
 *
 * Two shapes implement this interface, discriminated by `kind`:
 *
 * - [HierarchyFlowData] — authoring shape; editor derives positions, edges, viewport.
 * - [LayoutFlowData] — exact shape; positioned nodes + explicit edges.
 *
 * `mode` (when set on a subtype) is `"read"` / `"edit"` / `"submit"` and controls
 * which action buttons the editor renders.
 *
 * Mirrors the TypeScript `type FlowData = HierarchyFlowData | LayoutFlowData`.
 *
 * Serializes with `kind` as the JSON discriminator. The `@JsonClassDiscriminator`
 * annotation has been stable in practice since kotlinx.serialization 1.4 — the
 * `@OptIn` is required only because the annotation itself is still flagged
 * experimental. Pin `kotlinx-serialization-json` to `1.9.0` for reproducibility.
 */
@OptIn(ExperimentalSerializationApi::class)
@Serializable
@JsonClassDiscriminator("kind")
sealed interface FlowData
