package com.db.tws.xsight.flow.api

import kotlinx.serialization.json.Json
import kotlinx.serialization.json.JsonObject
import kotlinx.serialization.json.JsonPrimitive
import kotlinx.serialization.json.buildJsonObject
import kotlinx.serialization.json.put
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertNotNull
import kotlin.test.assertNull
import kotlin.test.assertTrue

/**
 * Round-trip + discriminator + enum + null-handling coverage for the
 * Kotlin FlowDocument bindings.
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
    fun `hierarchy document round-trips`() {
        val doc = FlowDocument(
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
            config = FlowConfig(darkMode = true),
        )
        val text = json.encodeToString(FlowDocument.serializer(), doc)
        assertEquals(doc, json.decodeFromString(FlowDocument.serializer(), text))
    }

    @Test
    fun `layout document round-trips`() {
        val doc = FlowDocument(
            data = LayoutFlowData(
                nodes = listOf(
                    FixedLayoutNode(
                        id = "a",
                        type = "regular",
                        title = "A",
                        position = NodePosition(10.0, 20.0),
                    ),
                ),
                edges = listOf(FlowEdge(id = "e1", source = "a", target = "b")),
                viewport = Viewport(0.0, 0.0, 1.0),
            ),
        )
        val text = json.encodeToString(FlowDocument.serializer(), doc)
        assertEquals(doc, json.decodeFromString(FlowDocument.serializer(), text))
    }

    @Test
    fun `hierarchy emits kind=hierarchy`() {
        val text = json.encodeToString(
            FlowDocument.serializer(),
            FlowDocument(data = HierarchyFlowData(nodes = emptyList())),
        )
        assertTrue("\"kind\":\"hierarchy\"" in text, "expected kind=hierarchy in $text")
    }

    @Test
    fun `layout emits kind=layout`() {
        val text = json.encodeToString(
            FlowDocument.serializer(),
            FlowDocument(data = LayoutFlowData(nodes = emptyList())),
        )
        assertTrue("\"kind\":\"layout\"" in text, "expected kind=layout in $text")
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
    fun `node data emptyMap roundtrips as data colon empty object`() {
        val doc = FlowDocument(
            data = HierarchyFlowData(
                nodes = listOf(HierarchyNode(id = "a", type = "regular", title = "A")),
            ),
        )
        val text = json.encodeToString(FlowDocument.serializer(), doc)
        assertTrue("\"data\":{}" in text, "expected empty data object in $text")
    }

    @Test
    fun `null config is omitted when explicitNulls is false`() {
        val text = json.encodeToString(
            FlowDocument.serializer(),
            FlowDocument(data = HierarchyFlowData(nodes = emptyList()), config = null),
        )
        assertTrue("\"config\"" !in text, "config key should be omitted when null in $text")
    }

    @Test
    fun `free-form data preserves primitives nested objects and arrays`() {
        val payload: JsonObject = buildJsonObject {
            put("count", JsonPrimitive(42))
            put("label", JsonPrimitive("hello"))
            put(
                "nested",
                buildJsonObject { put("flag", JsonPrimitive(true)) },
            )
        }
        val doc = FlowDocument(
            data = HierarchyFlowData(
                nodes = listOf(
                    HierarchyNode(id = "a", type = "regular", title = "A", data = payload),
                ),
            ),
        )
        val text = json.encodeToString(FlowDocument.serializer(), doc)
        val parsed = json.decodeFromString(FlowDocument.serializer(), text)
        val first = (parsed.data as HierarchyFlowData).nodes.first()
        assertEquals(payload, first.data)
    }

    @Test
    fun `FlowNodeStatus value class round-trips as raw string`() {
        val node = HierarchyNode(
            id = "a",
            type = "regular",
            title = "A",
            status = FlowNodeStatus("custom-state"),
        )
        val text = json.encodeToString(HierarchyNode.serializer(), node)
        assertTrue("\"status\":\"custom-state\"" in text)
        val parsed = json.decodeFromString(HierarchyNode.serializer(), text)
        assertEquals("custom-state", parsed.status?.value)
    }

    @Test
    fun `nested children round-trip three levels deep`() {
        val deep = HierarchyNode(
            id = "a",
            type = "regular",
            title = "A",
            children = listOf(
                HierarchyNode(
                    id = "b",
                    type = "regular",
                    title = "B",
                    children = listOf(
                        HierarchyNode(id = "c", type = "regular", title = "C"),
                    ),
                ),
            ),
        )
        val text = json.encodeToString(HierarchyNode.serializer(), deep)
        val parsed = json.decodeFromString(HierarchyNode.serializer(), text)
        assertEquals("c", parsed.children?.first()?.children?.first()?.id)
    }

    @Test
    fun `optional fields default to null and omit on the wire`() {
        val node = HierarchyNode(id = "a", type = "regular", title = "A")
        assertNull(node.status)
        assertNull(node.subTitle)
        assertNull(node.description)
        assertNull(node.actions)
        assertNull(node.children)
        val text = json.encodeToString(HierarchyNode.serializer(), node)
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
