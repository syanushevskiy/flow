import { beforeEach, describe, expect, it } from "vitest";
import { act, renderHook } from "@testing-library/react";
import { useInternalFlow } from "../use-flow";
import { resetFlow, flowState } from "../../stores/flow.store";

beforeEach(() => {
  resetFlow();
});

describe("useInternalFlow", () => {
  it("returns empty defaults", () => {
    const { result } = renderHook(() => useInternalFlow());
    expect(result.current.nodes).toEqual([]);
    expect(result.current.edges).toEqual([]);
    expect(result.current.viewport).toEqual({ x: 0, y: 0, zoom: 1 });
    expect(result.current.selectedNodes).toEqual([]);
    expect(result.current.nodeCount).toBe(0);
    expect(result.current.edgeCount).toBe(0);
    expect(result.current.hasSelection).toBe(false);
  });

  it("reflects nodes and selection from the store", () => {
    flowState.nodes = [
      { id: "a", type: "regular", position: { x: 0, y: 0 }, data: {} },
      { id: "b", type: "regular", position: { x: 0, y: 0 }, data: {} },
    ];
    flowState.selectedNodeIds = ["b"];

    const { result } = renderHook(() => useInternalFlow());
    expect(result.current.nodeCount).toBe(2);
    expect(result.current.hasSelection).toBe(true);
    expect(result.current.selectedNodes.map((n) => n.id)).toEqual(["b"]);
  });

  it("setViewport updates the store", () => {
    const { result } = renderHook(() => useInternalFlow());
    act(() => result.current.setViewport({ x: 10, y: 20, zoom: 0.5 }));
    expect(flowState.viewport).toEqual({ x: 10, y: 20, zoom: 0.5 });
  });

  it("selectNodes replaces the selection", () => {
    flowState.nodes = [{ id: "a", type: "regular", position: { x: 0, y: 0 }, data: {} }];
    const { result } = renderHook(() => useInternalFlow());
    act(() => result.current.selectNodes(["a"]));
    expect(flowState.selectedNodeIds).toEqual(["a"]);
  });
});
