package com.db.tws.xsight.flow.api

import kotlinx.serialization.json.Json
import kotlinx.serialization.json.buildJsonObject
import kotlinx.serialization.json.put
import kotlinx.serialization.json.putJsonObject
import java.io.File
import kotlin.test.Test
import kotlin.test.assertEquals

/**
 * Cross-language contract sentinel.
 *
 * Builds a `FlowDocument` from Kotlin, serializes it with the Json
 * config the README mandates, and asserts that the resulting JSON —
 * when parsed back to a `JsonElement` to remove whitespace differences
 * — equals the parsed contents of `test-fixtures/flow-document.golden.json`.
 *
 * The same golden file is read by a vitest test in the TypeScript
 * monorepo (`packages/flow-schema/src/__tests__/kotlin-golden.test.ts`)
 * which parses it through `flowDocumentSchema`. If either side drifts,
 * exactly one of the two tests fails — the test that fails tells you
 * which side is wrong.
 */
class GoldenFixtureTest {
    private val json = Json {
        encodeDefaults = true
        explicitNulls = false
        ignoreUnknownKeys = true
    }

    @Test
    fun `kotlin emits the golden fixture`() {
        val document = FlowDocument(
            data = FlowData(
                nodes = listOf(
                    FlowNode(
                        id = "root",
                        type = "regular",
                        title = "Root",
                        status = FlowNodeStatus.SUCCESS,
                        form = NodeForm(
                            schema = buildJsonObject {
                                put("type", "object")
                                putJsonObject("properties") {
                                    putJsonObject("id") {
                                        put("type", "string")
                                        put("title", "Action ID")
                                        put("default", "root")
                                    }
                                }
                            },
                        ),
                        contextDisplay = ContextDisplay(
                            columns = listOf(
                                ContextDisplayColumn(key = "amount", label = "Amount", pick = ContextPick.FIRST),
                                ContextDisplayColumn(key = "iban"),
                            ),
                        ),
                    ),
                    FlowNode(id = "child", type = "regular", title = "Child"),
                ),
                edges = listOf(FlowEdge(id = "root-child", source = "root", target = "child")),
                mode = FlowMode.EDIT,
            ),
            config = FlowConfig(darkMode = true, ringType = RingType.OUTER),
            revision = "rev-1",
        )

        val emitted = json.parseToJsonElement(json.encodeToString(FlowDocument.serializer(), document))
        val golden = json.parseToJsonElement(
            File("test-fixtures/flow-document.golden.json").readText(),
        )
        assertEquals(golden, emitted, "Kotlin output diverged from the golden fixture")
    }

    @Test
    fun `kotlin emits the execution-state golden fixture`() {
        val state = ExecutionState(
            revision = "rev-1",
            nodes = mapOf(
                "root" to NodeExecution(status = FlowNodeStatus.SUCCESS),
                "child" to NodeExecution(
                    status = FlowNodeStatus.FAILED,
                    counts = listOf(
                        NodeStatusCount(status = FlowNodeStatus.SUCCESS, count = 10),
                        NodeStatusCount(status = FlowNodeStatus.FAILED, count = 5),
                        NodeStatusCount(status = FlowNodeStatus.RUNNING, count = 3),
                    ),
                    preview = listOf(
                        ContextRow(
                            contextId = "p-1",
                            label = "Payment #1",
                            status = FlowNodeStatus.FAILED,
                            values = mapOf(
                                "amount" to "10.00",
                                "iban" to "DE89370400440532013000",
                            ),
                        ),
                        ContextRow(contextId = "p-2", status = FlowNodeStatus.RUNNING),
                    ),
                ),
            ),
            focus = ExecutionFocus(
                contextId = "p-1",
                label = "Payment #1",
                traversedEdgeIds = listOf("root-child"),
            ),
        )

        val emitted = json.parseToJsonElement(json.encodeToString(ExecutionState.serializer(), state))
        val golden = json.parseToJsonElement(
            File("test-fixtures/execution-state.golden.json").readText(),
        )
        assertEquals(golden, emitted, "Kotlin output diverged from the execution-state golden fixture")
    }
}
