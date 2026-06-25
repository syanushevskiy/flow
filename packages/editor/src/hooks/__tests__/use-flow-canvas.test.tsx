import { beforeEach, describe, expect, it } from "vitest";
import { act, renderHook } from "@testing-library/react";
import { useFlowCanvas } from "../use-flow-canvas";
import { resetFlow, flowState } from "../../stores/flow.store";
import { resetEditor } from "../../stores/reset-editor";
import { setMode } from "../../stores/tool.store";
import { selectionState } from "../../stores/selection.store";
import { setLayoutReady } from "../../stores/render-gate.store";

beforeEach(() => {
  resetFlow();
  resetEditor();
});

describe("useFlowCanvas", () => {
  it("exposes current nodes, edges, and viewport from the store once layout is ready", () => {
    flowState.nodes = [{ id: "a", type: "regular", position: { x: 0, y: 0 }, data: {} }];
    flowState.viewport = { x: 10, y: 20, zoom: 0.5 };
    setLayoutReady(true);
    const { result } = renderHook(() => useFlowCanvas());
    expect(result.current.nodes).toHaveLength(1);
    expect(result.current.viewport).toEqual({ x: 10, y: 20, zoom: 0.5 });
  });

  it("withholds nodes/edges from React Flow until layout is ready (render gate)", () => {
    flowState.nodes = [{ id: "a", type: "regular", position: { x: 0, y: 0 }, data: {} }];
    flowState.edges = [{ id: "e", source: "a", target: "a" }];
    // resetEditor() left the gate closed; nodes must not be exposed yet —
    // they'd otherwise mount at pre-layout positions and re-render.
    const { result, rerender } = renderHook(() => useFlowCanvas());
    expect(result.current.nodes).toHaveLength(0);
    expect(result.current.edges).toHaveLength(0);
    // Viewport is still exposed (it's not position-thrash-prone).
    act(() => setLayoutReady(true));
    rerender();
    expect(result.current.nodes).toHaveLength(1);
    expect(result.current.edges).toHaveLength(1);
  });

  it("isEditMode follows toolState.mode", async () => {
    const { result } = renderHook(() => useFlowCanvas());
    expect(result.current.isEditMode).toBe(false);
    await act(async () => {
      setMode("edit");
      await Promise.resolve();
    });
    expect(result.current.isEditMode).toBe(true);
  });

  it("onSelectionChange writes selected node ids to the store", () => {
    const { result } = renderHook(() => useFlowCanvas());
    act(() => {
      result.current.onSelectionChange({
        nodes: [{ id: "n1" }, { id: "n2" }] as { id: string }[],
        edges: [],
      });
    });
    expect(flowState.selectedNodeIds).toEqual(["n1", "n2"]);
  });

  it("onSelectionChange mirrors the first selected id into the sidebar selection store", () => {
    const { result } = renderHook(() => useFlowCanvas());
    act(() => {
      result.current.onSelectionChange({
        nodes: [{ id: "n1" }, { id: "n2" }] as { id: string }[],
        edges: [],
      });
    });
    expect(selectionState.selectedNodeId).toBe("n1");
  });

  it("onSelectionChange clears the sidebar selection when nothing is selected", () => {
    selectionState.selectedNodeId = "previous";
    const { result } = renderHook(() => useFlowCanvas());
    act(() => {
      result.current.onSelectionChange({ nodes: [], edges: [] });
    });
    expect(selectionState.selectedNodeId).toBeNull();
  });

  it("onViewportChange updates the store viewport", () => {
    const { result } = renderHook(() => useFlowCanvas());
    act(() => result.current.onViewportChange({ x: 5, y: 6, zoom: 2 }));
    expect(flowState.viewport).toEqual({ x: 5, y: 6, zoom: 2 });
  });

  it("onNodesChange applies remove changes in edit mode", () => {
    setMode("edit");
    flowState.nodes = [
      { id: "a", type: "regular", position: { x: 0, y: 0 }, data: {} },
      { id: "b", type: "regular", position: { x: 0, y: 0 }, data: {} },
    ];
    const { result } = renderHook(() => useFlowCanvas());
    act(() => result.current.onNodesChange([{ id: "a", type: "remove" }]));
    expect(flowState.nodes.map((n) => n.id)).toEqual(["b"]);
  });

  it("onEdgesChange applies remove changes in edit mode", () => {
    setMode("edit");
    flowState.edges = [
      { id: "e1", source: "a", target: "b" },
      { id: "e2", source: "b", target: "c" },
    ];
    const { result } = renderHook(() => useFlowCanvas());
    act(() => result.current.onEdgesChange([{ id: "e1", type: "remove" }]));
    expect(flowState.edges.map((e) => e.id)).toEqual(["e2"]);
  });

  it("in read mode, onNodesChange ignores remove but still applies selection", () => {
    flowState.nodes = [
      { id: "a", type: "regular", position: { x: 0, y: 0 }, data: {} },
      { id: "b", type: "regular", position: { x: 0, y: 0 }, data: {} },
    ];
    const { result } = renderHook(() => useFlowCanvas()); // default read mode
    act(() =>
      result.current.onNodesChange([
        { id: "a", type: "remove" },
        { id: "a", type: "select", selected: true },
      ]),
    );
    // remove dropped (still 2 nodes) but the select change applied
    expect(flowState.nodes.map((n) => n.id)).toEqual(["a", "b"]);
    expect((flowState.nodes.find((n) => n.id === "a") as { selected?: boolean }).selected).toBe(
      true,
    );
  });

  it("in read mode, onEdgesChange ignores remove changes", () => {
    flowState.edges = [
      { id: "e1", source: "a", target: "b" },
      { id: "e2", source: "b", target: "c" },
    ];
    const { result } = renderHook(() => useFlowCanvas());
    act(() => result.current.onEdgesChange([{ id: "e1", type: "remove" }]));
    expect(flowState.edges.map((e) => e.id)).toEqual(["e1", "e2"]);
  });

  it("onConnect adds an edge for distinct source/target", () => {
    const { result } = renderHook(() => useFlowCanvas());
    act(() =>
      result.current.onConnect({
        source: "a",
        target: "b",
        sourceHandle: null,
        targetHandle: null,
      }),
    );
    expect(flowState.edges).toHaveLength(1);
    expect(flowState.edges[0]).toMatchObject({ source: "a", target: "b", type: "animated" });
  });

  it("onConnect is a no-op when source equals target", () => {
    const { result } = renderHook(() => useFlowCanvas());
    act(() =>
      result.current.onConnect({
        source: "a",
        target: "a",
        sourceHandle: null,
        targetHandle: null,
      }),
    );
    expect(flowState.edges).toHaveLength(0);
  });

  it("onConnect is a no-op when source or target is missing", () => {
    const { result } = renderHook(() => useFlowCanvas());
    act(() =>
      result.current.onConnect({
        source: null,
        target: "b",
        sourceHandle: null,
        targetHandle: null,
      }),
    );
    expect(flowState.edges).toHaveLength(0);
  });

  describe("render projection", () => {
    it("projects a node to the render shape (display + form + subflowId), dropping host data", () => {
      flowState.nodes = [
        {
          id: "a",
          type: "subflow",
          title: "Resolve",
          status: "running",
          subflowId: "sub-1",
          form: { schema: { type: "object", properties: { q: { title: "Q", default: "v" } } } },
          position: { x: 0, y: 0 },
          data: { secret: "x" },
        },
      ];
      setLayoutReady(true);
      const { result } = renderHook(() => useFlowCanvas());
      const rd = result.current.nodes[0].data as Record<string, unknown>;
      expect(rd).toMatchObject({
        title: "Resolve",
        status: "running",
        statusLabel: undefined,
        type: "subflow",
        subflowId: "sub-1",
      });
      expect(rd.form).toBeDefined();
      // host `data` is never rendered
      expect(rd).not.toHaveProperty("secret");
    });

    it("keeps a stable render-node reference when an unrelated store field changes", () => {
      flowState.nodes = [
        { id: "a", type: "regular", title: "A", position: { x: 0, y: 0 }, data: {} },
      ];
      setLayoutReady(true);
      const { result, rerender } = renderHook(() => useFlowCanvas());
      const first = result.current.nodes[0];
      act(() => {
        flowState.viewport = { x: 99, y: 99, zoom: 2 };
      });
      rerender();
      // memoised: an unchanged node keeps the same projected object (no re-render churn)
      expect(result.current.nodes[0]).toBe(first);
    });

    it("reflects fresh content (no stale cache) when a node changes", () => {
      flowState.nodes = [
        { id: "a", type: "regular", title: "Old", position: { x: 0, y: 0 }, data: {} },
      ];
      setLayoutReady(true);
      const { result, rerender } = renderHook(() => useFlowCanvas());
      act(() => {
        flowState.nodes[0].title = "New";
      });
      rerender();
      expect((result.current.nodes[0].data as { title?: string }).title).toBe("New");
    });
  });
});
