import { beforeEach, describe, expect, it } from "vitest";
import { act, renderHook } from "@testing-library/react";
import type { FlowData } from "com.db.tws.xsight.flow.api";
import { useEditMode } from "../use-edit-mode";
import { resetEditor } from "../../stores/reset-editor";
import { resetFlow, flowState } from "../../stores/flow.store";
import { toolState, setMode } from "../../stores/tool.store";
import { editModeState } from "../../stores/edit-mode.store";

beforeEach(() => {
  resetEditor();
  resetFlow();
});

describe("useEditMode", () => {
  it("isEditMode tracks toolState.mode === 'edit'", async () => {
    const { result } = renderHook(() => useEditMode());
    expect(result.current.isEditMode).toBe(false);
    await act(async () => {
      setMode("edit");
      await Promise.resolve();
    });
    expect(result.current.isEditMode).toBe(true);
  });

  it("enterEditMode captures a snapshot and sets mode=edit", () => {
    flowState.nodes = [{ id: "a", type: "regular", title: "", position: { x: 0, y: 0 }, data: {} }];
    const { result } = renderHook(() => useEditMode());
    act(() => result.current.enterEditMode());
    expect(toolState.mode).toBe("edit");
    expect(editModeState.editSnapshot).not.toBeNull();
  });

  it("cancelEditMode restores the snapshot and exits edit mode", () => {
    flowState.nodes = [{ id: "a", type: "regular", title: "", position: { x: 0, y: 0 }, data: {} }];
    const { result } = renderHook(() => useEditMode());
    act(() => result.current.enterEditMode());
    flowState.nodes.push({
      id: "b",
      type: "regular",
      title: "",
      position: { x: 0, y: 0 },
      data: {},
    });
    act(() => result.current.cancelEditMode());
    expect(flowState.nodes.map((n) => n.id)).toEqual(["a"]);
    expect(toolState.mode).not.toBe("edit");
  });

  it("saveEditMode returns position-free FlowData (no kind, no viewport) and exits edit mode", () => {
    flowState.nodes = [{ id: "a", type: "regular", title: "", position: { x: 0, y: 0 }, data: {} }];
    const { result } = renderHook(() => useEditMode());
    act(() => result.current.enterEditMode());
    let data: FlowData | undefined;
    act(() => {
      data = result.current.saveEditMode();
    });
    expect(data).toBeDefined();
    expect(data).not.toHaveProperty("kind");
    expect(data).not.toHaveProperty("viewport");
    expect(data!.nodes).toHaveLength(1);
    // Derived geometry must never leave the editor.
    expect(data!.nodes[0]).not.toHaveProperty("position");
    expect(toolState.mode).not.toBe("edit");
  });

  it("startEditingTitle / startEditingSubtitle set editingField", async () => {
    const { result } = renderHook(() => useEditMode());
    await act(async () => {
      result.current.startEditingTitle("n1");
      await Promise.resolve();
    });
    expect(result.current.editingNodeId).toBe("n1");
    expect(result.current.editingField).toBe("title");

    await act(async () => {
      result.current.startEditingSubtitle("n1");
      await Promise.resolve();
    });
    expect(result.current.editingField).toBe("subTitle");
  });

  it("commitTitleChange updates node.title and clears editing", () => {
    flowState.nodes = [
      { id: "a", type: "regular", title: "Old", position: { x: 0, y: 0 }, data: {} },
    ];
    const { result } = renderHook(() => useEditMode());
    act(() => result.current.startEditingTitle("a"));
    act(() => result.current.commitTitleChange("a", "New"));
    expect(flowState.nodes[0].title).toBe("New");
    expect(flowState.nodes[0].data.title).toBe("New");
    expect(result.current.editingNodeId).toBeNull();
  });

  it("commitSubtitleChange updates node.subTitle and clears editing", () => {
    flowState.nodes = [
      {
        id: "a",
        type: "regular",
        title: "T",
        subTitle: "Old",
        position: { x: 0, y: 0 },
        data: {},
      },
    ];
    const { result } = renderHook(() => useEditMode());
    act(() => result.current.startEditingSubtitle("a"));
    act(() => result.current.commitSubtitleChange("a", "New"));
    expect(flowState.nodes[0].subTitle).toBe("New");
    expect(flowState.nodes[0].data.subTitle).toBe("New");
    expect(result.current.editingField).toBeNull();
  });

  it("clearEditing resets node id and field to null", () => {
    const { result } = renderHook(() => useEditMode());
    act(() => result.current.startEditingTitle("n1"));
    act(() => result.current.clearEditing());
    expect(result.current.editingNodeId).toBeNull();
    expect(result.current.editingField).toBeNull();
  });
});
