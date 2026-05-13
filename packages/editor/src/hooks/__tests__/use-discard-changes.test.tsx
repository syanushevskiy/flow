import { beforeEach, describe, expect, it } from "vitest";
import { act, renderHook } from "@testing-library/react";
import type { FlowData, FixedLayoutNode } from "com.db.tws.xsight.flow.api";
import { useDiscardChanges } from "../use-discard-changes";
import { flowState, setFlowData, addNode, removeNode, resetFlow } from "../../stores/flow.store";

const seed: FlowData = {
  kind: "layout",
  nodes: [{ id: "a", type: "regular", title: "A", position: { x: 0, y: 0 }, data: { title: "A" } }],
  edges: [],
};

beforeEach(() => {
  resetFlow();
});

describe("useDiscardChanges", () => {
  it("starts closed", () => {
    const { result } = renderHook(() => useDiscardChanges());
    expect(result.current.open).toBe(false);
  });

  it("isDirty=false after fresh load", () => {
    setFlowData(seed);
    const { result } = renderHook(() => useDiscardChanges());
    expect(result.current.isDirty).toBe(false);
  });

  it("isDirty=true after mutating loaded state", () => {
    setFlowData(seed);
    addNode({
      id: "b",
      type: "regular",
      title: "B",
      position: { x: 100, y: 0 },
      data: {},
    } as FixedLayoutNode);
    const { result } = renderHook(() => useDiscardChanges());
    expect(result.current.isDirty).toBe(true);
  });

  it("hasPristine reflects whether data has been loaded", () => {
    const before = renderHook(() => useDiscardChanges());
    expect(before.result.current.hasPristine).toBe(false);
    setFlowData(seed);
    const after = renderHook(() => useDiscardChanges());
    expect(after.result.current.hasPristine).toBe(true);
  });

  it("onConfirm restores pristine and closes the dialog", () => {
    setFlowData(seed);
    addNode({
      id: "b",
      type: "regular",
      title: "B",
      position: { x: 0, y: 0 },
      data: {},
    } as FixedLayoutNode);
    removeNode("a");
    const { result } = renderHook(() => useDiscardChanges());
    act(() => result.current.onOpenChange(true));
    expect(result.current.open).toBe(true);
    act(() => result.current.onConfirm());
    expect(result.current.open).toBe(false);
    expect(flowState.nodes).toHaveLength(1);
    expect(flowState.nodes[0].id).toBe("a");
    expect(result.current.isDirty).toBe(false);
  });

  it("onOpenChange controls the dialog directly", () => {
    const { result } = renderHook(() => useDiscardChanges());
    act(() => result.current.onOpenChange(true));
    expect(result.current.open).toBe(true);
    act(() => result.current.onOpenChange(false));
    expect(result.current.open).toBe(false);
  });

  it("onConfirm is a no-op when state is already clean (defensive)", () => {
    setFlowData(seed);
    const { result } = renderHook(() => useDiscardChanges());
    expect(result.current.isDirty).toBe(false);
    act(() => result.current.onOpenChange(true));
    const before = JSON.stringify(flowState.nodes);
    act(() => result.current.onConfirm());
    expect(JSON.stringify(flowState.nodes)).toBe(before);
    expect(result.current.open).toBe(false);
  });

  it("isEditMode reflects the tool store mode", async () => {
    const { setMode } = await import("../../stores/tool.store");
    const { result } = renderHook(() => useDiscardChanges());
    expect(result.current.isEditMode).toBe(false);
    await act(async () => {
      setMode("edit");
      await Promise.resolve();
    });
    expect(result.current.isEditMode).toBe(true);
  });
});
