package com.db.tws.xsight.flow.api

import kotlinx.serialization.json.Json
import kotlinx.serialization.json.buildJsonObject
import kotlinx.serialization.json.put
import kotlinx.serialization.json.putJsonObject
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertNotNull
import kotlin.test.assertNull
import kotlin.test.assertTrue

/**
 * Round-trip + enum + null-handling coverage for the Kotlin FlowDocument
 * bindings.
 *
 * The `Json` configuration here mirrors what the README recommends for
 * Ktor's content negotiation. If a server diverges from this config,
 * the wire shape may stop matching the TypeScript zod schema.
 */
class FlowDocumentTest {
    private val json = Json {
        encodeDefaults = true
        explicitNulls = false
        ignoreUnknownKeys = true
    }

    @Test
    fun `flow document round-trips`() {
        val doc = FlowDocument(
            data = FlowData(
                nodes = listOf(
                    FlowNode(
                        id = "root",
                        type = "regular",
                        title = "Root",
                        status = FlowNodeStatus.SUCCESS,
                    ),
                    FlowNode(id = "child", type = "regular", title = "Child"),
                ),
                edges = listOf(FlowEdge(id = "root-child", source = "root", target = "child")),
                viewport = Viewport(0.0, 0.0, 1.0),
                mode = FlowMode.EDIT,
            ),
            config = FlowConfig(darkMode = true),
        )
        val text = json.encodeToString(FlowDocument.serializer(), doc)
        assertEquals(doc, json.decodeFromString(FlowDocument.serializer(), text))
    }

    @Test
    fun `node form and subflowId round-trip`() {
        val node = FlowNode(
            id = "n",
            type = "subflow",
            title = "Sub",
            subflowId = "target-flow",
            form = NodeForm(
                schema = buildJsonObject {
                    put("type", "object")
                    putJsonObject("properties") {
                        putJsonObject("id") {
                            put("type", "string")
                            put("default", "x")
                        }
                    }
                },
                uiSchema = buildJsonObject {
                    putJsonObject("id") { put("ui:widget", "textarea") }
                },
            ),
        )
        val text = json.encodeToString(FlowNode.serializer(), node)
        assertEquals(node, json.decodeFromString(FlowNode.serializer(), text))
        assertTrue("\"subflowId\":\"target-flow\"" in text)
        assertTrue("\"form\"" in text)
    }

    @Test
    fun `flow document omits no required key`() {
        val text = json.encodeToString(
            FlowDocument.serializer(),
            FlowDocument(data = FlowData(nodes = emptyList(), edges = emptyList())),
        )
        assertTrue("\"nodes\":[]" in text, "expected nodes array in $text")
        assertTrue("\"edges\":[]" in text, "expected edges array in $text")
    }

    @Test
    fun `FlowMode serializes as lowercase strings`() {
        assertTrue("\"read\"" in json.encodeToString(FlowMode.serializer(), FlowMode.READ))
        assertTrue("\"edit\"" in json.encodeToString(FlowMode.serializer(), FlowMode.EDIT))
        assertTrue("\"submit\"" in json.encodeToString(FlowMode.serializer(), FlowMode.SUBMIT))
    }

    @Test
    fun `RingType serializes as lowercase strings`() {
        assertTrue("\"outer\"" in json.encodeToString(RingType.serializer(), RingType.OUTER))
        assertTrue("\"inset\"" in json.encodeToString(RingType.serializer(), RingType.INSET))
    }

    @Test
    fun `null config is omitted when explicitNulls is false`() {
        val text = json.encodeToString(
            FlowDocument.serializer(),
            FlowDocument(
                data = FlowData(nodes = emptyList(), edges = emptyList()),
                config = null,
            ),
        )
        assertTrue("\"config\"" !in text, "config key should be omitted when null in $text")
    }

    @Test
    fun `FlowNodeStatus value class round-trips as raw string`() {
        val node = FlowNode(
            id = "a",
            type = "regular",
            title = "A",
            status = FlowNodeStatus("custom-state"),
        )
        val text = json.encodeToString(FlowNode.serializer(), node)
        assertTrue("\"status\":\"custom-state\"" in text)
        val parsed = json.decodeFromString(FlowNode.serializer(), text)
        assertEquals("custom-state", parsed.status?.value)
    }

    @Test
    fun `optional fields default to null and omit on the wire`() {
        val node = FlowNode(id = "a", type = "regular", title = "A")
        assertNull(node.status)
        assertNull(node.subTitle)
        assertNull(node.description)
        assertNull(node.actions)
        val text = json.encodeToString(FlowNode.serializer(), node)
        assertTrue("\"status\"" !in text)
        assertTrue("\"subTitle\"" !in text)
        assertTrue("\"description\"" !in text)
    }

    @Test
    fun `FLOW_API_VERSION is set`() {
        assertNotNull(FLOW_API_VERSION)
        assertTrue(FLOW_API_VERSION.matches(Regex("\\d+\\.\\d+\\.\\d+")))
    }
}
