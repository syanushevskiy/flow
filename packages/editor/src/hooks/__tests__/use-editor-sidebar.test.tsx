import { beforeEach, describe, expect, it } from "vitest";
import { act, renderHook } from "@testing-library/react";
import { useEditorSidebar } from "../use-editor-sidebar";
import { resetEditor } from "../../stores/reset-editor";
import { resetFlow, flowState } from "../../stores/flow.store";
import { selectNode, selectEdge, selectionState } from "../../stores/selection.store";

beforeEach(() => {
  resetEditor();
  resetFlow();
});

describe("useEditorSidebar", () => {
  it("exposes null selectedNode/selectedEdge when nothing is selected", () => {
    const { result } = renderHook(() => useEditorSidebar());
    expect(result.current.selectedNode).toBeNull();
    expect(result.current.selectedEdge).toBeNull();
  });

  it("returns the selected node from the flow state", () => {
    flowState.nodes = [
      { id: "a", type: "regular", title: "A", position: { x: 0, y: 0 }, data: {} },
      { id: "b", type: "regular", title: "B", position: { x: 0, y: 0 }, data: {} },
    ];
    selectNode("b");
    const { result } = renderHook(() => useEditorSidebar());
    expect(result.current.selectedNode?.id).toBe("b");
  });

  it("returns the selected edge from the flow state", () => {
    flowState.edges = [{ id: "e1", source: "a", target: "b", type: "animated" }];
    selectEdge("e1");
    const { result } = renderHook(() => useEditorSidebar());
    expect(result.current.selectedEdge?.id).toBe("e1");
  });

  it("selectedNode is null when the selected id is not in the flow", () => {
    selectNode("ghost");
    const { result } = renderHook(() => useEditorSidebar());
    expect(result.current.selectedNode).toBeNull();
  });

  it("clearSelection clears node and edge selection (closes the drawer)", async () => {
    selectNode("a");
    const { result } = renderHook(() => useEditorSidebar());
    await act(async () => {
      result.current.clearSelection();
      await Promise.resolve();
    });
    expect(selectionState.selectedNodeId).toBeNull();
    expect(selectionState.selectedEdgeId).toBeNull();
  });
});
