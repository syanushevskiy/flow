package com.db.tws.xsight.flow.api

import kotlinx.serialization.json.Json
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
 * monorepo (`packages/flow-schema/src/__tests__/golden-kotlin.test.ts`)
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
            data = HierarchyFlowData(
                nodes = listOf(
                    HierarchyNode(
                        id = "root",
                        type = "regular",
                        title = "Root",
                        status = FlowNodeStatus.SUCCESS,
                        children = listOf(
                            HierarchyNode(id = "child", type = "regular", title = "Child"),
                        ),
                    ),
                ),
                mode = FlowMode.EDIT,
            ),
            config = FlowConfig(darkMode = true, ringType = RingType.OUTER),
        )

        val emitted = json.parseToJsonElement(json.encodeToString(FlowDocument.serializer(), document))
        val golden = json.parseToJsonElement(
            File("test-fixtures/flow-document.golden.json").readText(),
        )
        assertEquals(golden, emitted, "Kotlin output diverged from the golden fixture")
    }
}
