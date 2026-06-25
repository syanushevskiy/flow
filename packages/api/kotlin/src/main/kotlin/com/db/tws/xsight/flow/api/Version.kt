package com.db.tws.xsight.flow.api

/**
 * Version of the FlowDocument wire contract these Kotlin bindings model.
 *
 * Bumped whenever any of the TypeScript source files in
 * `packages/api/src/` or the zod schema in `packages/flow-schema/src/`
 * changes shape. Server teams can read this constant to confirm the
 * version they're integrating against and to drive their own
 * compatibility checks (e.g. include `X-Flow-Api-Version` header).
 *
 * Bump rules (semver):
 * - **PATCH** — comments, KDoc, doc-only changes.
 * - **MINOR** — additive optional field, new enum value, new node type.
 * - **MAJOR** — required field added/removed, field type narrowed,
 *   discriminator value renamed, anything that breaks an existing
 *   payload.
 */
const val FLOW_API_VERSION: String = "0.2.0"
