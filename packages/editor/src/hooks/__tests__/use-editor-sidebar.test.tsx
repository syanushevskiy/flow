import { beforeEach, describe, expect, it } from "vitest";
import { act, renderHook } from "@testing-library/react";
import { useEditorSidebar } from "../use-editor-sidebar";
import { resetEditor } from "../../stores/reset-editor";
import { resetFlow, flowState } from "../../stores/flow.store";
import { selectNode } from "../../stores/selection.store";

beforeEach(() => {
  resetEditor();
  resetFlow();
});

describe("useEditorSidebar", () => {
  it("exposes null selectedNode when nothing is selected", () => {
    const { result } = renderHook(() => useEditorSidebar());
    expect(result.current.selectedNode).toBeNull();
    expect(result.current.isPropertiesOpen).toBe(true);
  });

  it("returns the selected node from the flow state", () => {
    flowState.nodes = [
      { id: "a", type: "regular", position: { x: 0, y: 0 }, data: {} },
      { id: "b", type: "regular", position: { x: 0, y: 0 }, data: {} },
    ];
    selectNode("b");
    const { result } = renderHook(() => useEditorSidebar());
    expect(result.current.selectedNode?.id).toBe("b");
  });

  it("selectedNode is null when the selected id is not in the flow", () => {
    selectNode("ghost");
    const { result } = renderHook(() => useEditorSidebar());
    expect(result.current.selectedNode).toBeNull();
  });

  it("togglePanel flips isPropertiesOpen", async () => {
    const { result } = renderHook(() => useEditorSidebar());
    expect(result.current.isPropertiesOpen).toBe(true);
    await act(async () => {
      result.current.togglePanel("properties");
      await Promise.resolve();
    });
    expect(result.current.isPropertiesOpen).toBe(false);
  });
});
