# Kotlin bindings for `com.db.tws.xsight.flow.api`

Hand-mapped Kotlin / kotlinx.serialization data classes that mirror the
TypeScript `FlowDocument` wire shape exported by
`packages/api/src/index.ts`. Drop these files into a Kotlin / Ktor
server and serve them as JSON; the `flow-fetch` TypeScript client
validates the response against the canonical `flowDocumentSchema` from
`com.db.tws.xsight.flow.schema`.

**Contract version:** see [`Version.kt`](src/main/kotlin/com/db/tws/xsight/flow/api/Version.kt) — `FLOW_API_VERSION`.

## Pinned versions

The TypeScript client expects the wire shape produced by these exact
toolchain versions. Pin in your server build to keep the round-trip
green.

| Component                  | Version   |
| -------------------------- | --------- |
| Kotlin                     | 2.3.0     |
| Ktor                       | 3.4.0     |
| kotlinx-serialization-json | **1.9.0** |

## Layout

```
src/main/kotlin/com/db/tws/xsight/flow/api/
  FlowDocument.kt        — { data, config? } envelope
  FlowData.kt            — sealed interface with `kind` discriminator
  HierarchyFlowData.kt   — kind="hierarchy" subtype
  LayoutFlowData.kt      — kind="layout" subtype
  FlowNode.kt            — FlowNodeBase interface, NodePosition, HierarchyNode, FixedLayoutNode
  FlowNodeStatus.kt      — value class wrapping the status string
  FlowEdge.kt            — FlowEdge
  FlowNodeAction.kt      — FlowNodeAction
  Viewport.kt            — Viewport
  FlowConfig.kt          — FlowConfig (with FlowConfig.DEFAULT)
  FlowMode.kt            — FlowMode enum (read/edit/submit)
  RingType.kt            — RingType enum (outer/inset)
  Version.kt             — FLOW_API_VERSION
src/test/kotlin/.../
  FlowDocumentTest.kt    — round-trip, discriminator, enum, optional-null coverage
  GoldenFixtureTest.kt   — emits a golden JSON; vitest validates the same file with zod
test-fixtures/
  flow-document.golden.json   — cross-language contract sentinel
build.gradle.kts             — minimal compile + test setup
settings.gradle.kts
```

## Quickstart

### 1. Vendor or depend

Either copy `src/main/kotlin/...` into your own Gradle module, or
include this folder as a Gradle subproject:

```kotlin
// settings.gradle.kts (your project)
include(":api-kotlin")
project(":api-kotlin").projectDir = file("path/to/packages/api/kotlin")
```

### 2. Gradle dependencies (your server)

```kotlin
plugins {
    kotlin("jvm") version "2.3.0"
    kotlin("plugin.serialization") version "2.3.0"
}

dependencies {
    implementation("io.ktor:ktor-server-core:3.4.0")
    implementation("io.ktor:ktor-server-netty:3.4.0")
    implementation("io.ktor:ktor-server-content-negotiation:3.4.0")
    implementation("io.ktor:ktor-serialization-kotlinx-json:3.4.0")
    implementation("org.jetbrains.kotlinx:kotlinx-serialization-json:1.9.0")
}
```

### 3. Wire the JSON serializer — exact config required

The TypeScript client relies on three Json options being set:

- `encodeDefaults = true` — required so `data: JsonObject(emptyMap())` survives as `"data":{}` on the wire (zod requires the key).
- `explicitNulls = false` — required so `config = null` is omitted, not emitted as `"config":null`.
- `ignoreUnknownKeys = true` — strongly recommended so the server tolerates schema additions made by the editor in newer versions.

The `kind` discriminator is set per-type via `@JsonClassDiscriminator("kind")` on `FlowData`, so the global `classDiscriminator` doesn't need to be touched.

```kotlin
import io.ktor.serialization.kotlinx.json.json
import io.ktor.server.application.Application
import io.ktor.server.application.install
import io.ktor.server.plugins.contentnegotiation.ContentNegotiation
import kotlinx.serialization.json.Json

fun Application.configureSerialization() {
    install(ContentNegotiation) {
        json(
            Json {
                encodeDefaults = true
                explicitNulls = false
                ignoreUnknownKeys = true
            }
        )
    }
}
```

### 4. Minimal handler

```kotlin
import com.db.tws.xsight.flow.api.*
import io.ktor.server.application.call
import io.ktor.server.response.respond
import io.ktor.server.routing.get
import io.ktor.server.routing.routing

fun Application.flowRoutes() {
    routing {
        get("/api/flow") {
            call.respond(
                FlowDocument(
                    data = HierarchyFlowData(
                        nodes = listOf(
                            HierarchyNode(id = "a", type = "regular", title = "Start"),
                        ),
                    ),
                ),
            )
        }
    }
}
```

The response body is exactly:

```json
{
  "data": {
    "kind": "hierarchy",
    "nodes": [{ "id": "a", "type": "regular", "title": "Start", "data": {} }]
  }
}
```

### 5. Realistic handler — hierarchy with mode + config

```kotlin
get("/api/flow") {
    call.respond(
        FlowDocument(
            data = HierarchyFlowData(
                nodes = listOf(
                    HierarchyNode(
                        id = "start",
                        type = "initiation",
                        title = "Trigger",
                        status = FlowNodeStatus.SUCCESS,
                        children = listOf(
                            HierarchyNode(
                                id = "validate",
                                type = "regular",
                                title = "Validate",
                            ),
                        ),
                    ),
                ),
                mode = FlowMode.EDIT,
            ),
            config = FlowConfig(darkMode = true, ringType = RingType.OUTER),
        ),
    )
}
```

### 6. Layout variant — explicit positions and edges

```kotlin
FlowDocument(
    data = LayoutFlowData(
        nodes = listOf(
            FixedLayoutNode(id = "a", type = "regular", title = "A", position = NodePosition(0.0, 0.0)),
            FixedLayoutNode(id = "b", type = "regular", title = "B", position = NodePosition(250.0, 0.0)),
        ),
        edges = listOf(FlowEdge(id = "a-b", source = "a", target = "b")),
        viewport = Viewport(0.0, 0.0, 1.0),
    ),
)
```

## Drift detection

Hand-mapped types between TypeScript and Kotlin will drift unless
something checks. Two sentinels guard the contract:

1. `src/test/kotlin/.../GoldenFixtureTest.kt` — Kotlin emits the
   `test-fixtures/flow-document.golden.json` shape and `assertEquals`
   against the parsed file.
2. `packages/flow-schema/src/__tests__/kotlin-golden.test.ts` — vitest
   reads the same golden file and validates it against the zod
   `flowDocumentSchema`.

If either side changes the wire shape without updating the other,
exactly one of the two tests fails. **Run both on every PR that
touches `packages/api/src/`, `packages/flow-schema/src/`, or this
folder.**

## Notes & deviations from TypeScript

- **`Record<string, unknown>` → `JsonObject`.** `data` on nodes/edges and `toolbar` on config are free-form. `JsonObject` is `Map<String, JsonElement>` with stable equality and tighter integration with the kotlinx accessors (`element.jsonObject["key"]`).
- **`x`, `y`, `zoom` are `Double`.** TypeScript `number` is IEEE-754 double; `Double` round-trips safely. Use `0.0` literals — `Int` does not implicitly coerce.
- **`FlowNodeBaseStatus` is `FlowNodeStatus` value class.** Wraps a plain `String` with zero runtime cost; companion exposes `SUCCESS`/`RUNNING`/`FAILED`. Wire shape is the raw string.
- **`@EncodeDefault(EncodeDefault.Mode.ALWAYS)` on `data`.** Forces `"data":{}` to appear on the wire even if a server overrides `encodeDefaults = false`.
- **`HierarchyNode` and `FixedLayoutNode` implement `FlowNodeBase` interface.** No open inheritance — kotlinx.serialization works with closed data classes, the interface only contributes shared property declarations.
- **`@JsonClassDiscriminator("kind")` requires `@OptIn(ExperimentalSerializationApi::class)`.** Stable in practice since 1.4.x but still flagged experimental. Pinning kotlinx-serialization-json to **1.9.0** removes the surprise risk; if you bump, re-run the round-trip suite.

## Production checklist

Before exposing a `/api/flow` endpoint to the editor:

- [ ] Pin all three versions in your build (Kotlin / Ktor / kotlinx-json).
- [ ] Wire `Json {}` with the three options above (encodeDefaults, explicitNulls, ignoreUnknownKeys).
- [ ] Configure CORS (`Access-Control-Allow-Origin`) for the editor host's origin if it lives on a different domain.
- [ ] Decide auth posture (Basic / Bearer / mTLS); the playground sends arbitrary `Authorization` headers.
- [ ] Hook up `GoldenFixtureTest.kt` and `kotlin-golden.test.ts` in CI so a TS-side schema change immediately flags the Kotlin side.
- [ ] Bump `FLOW_API_VERSION` whenever any wire field changes.
