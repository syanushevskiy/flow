import { beforeEach, describe, expect, it, vi } from "vitest";
import { act, renderHook } from "@testing-library/react";
import { EditorContext, type EditorContextValue } from "../../providers/editor.provider";
import { useEditorToolbar } from "../use-editor-toolbar";
import { resetEditor } from "../../stores/reset-editor";
import { resetFlow, flowState } from "../../stores/flow.store";
import { toolState } from "../../stores/tool.store";
import { historyState, pushHistory } from "../../stores/history.store";

beforeEach(() => {
  resetEditor();
  resetFlow();
  historyState.past = [];
  historyState.future = [];
});

function wrap(ctx: EditorContextValue) {
  return ({ children }: { children: React.ReactNode }) => (
    <EditorContext.Provider value={ctx}>{children}</EditorContext.Provider>
  );
}

function makeCtx(): EditorContextValue {
  return { receiver: null, lastMessage: null, sendEvent: vi.fn() };
}

describe("useEditorToolbar", () => {
  it("exposes tool and canUndo/canRedo flags", () => {
    const { result } = renderHook(() => useEditorToolbar(), { wrapper: wrap(makeCtx()) });
    expect(result.current.tool).toBe("select");
    expect(result.current.canUndo).toBe(false);
    expect(result.current.canRedo).toBe(false);
  });

  it("canUndo reflects history state", () => {
    pushHistory({ type: "ADD_NODE", data: {}, timestamp: 1 });
    const { result } = renderHook(() => useEditorToolbar(), { wrapper: wrap(makeCtx()) });
    expect(result.current.canUndo).toBe(true);
  });

  it("zoomIn scales viewport zoom up, capped at 3", () => {
    toolState.mode = "read";
    flowState.viewport = { x: 0, y: 0, zoom: 2.9 };
    const { result } = renderHook(() => useEditorToolbar(), { wrapper: wrap(makeCtx()) });
    act(() => result.current.zoomIn());
    expect(flowState.viewport.zoom).toBeLessThanOrEqual(3);
    expect(flowState.viewport.zoom).toBeGreaterThan(2.9);
  });

  it("zoomOut scales viewport zoom down, floored at 0.1", () => {
    flowState.viewport = { x: 0, y: 0, zoom: 0.11 };
    const { result } = renderHook(() => useEditorToolbar(), { wrapper: wrap(makeCtx()) });
    act(() => result.current.zoomOut());
    expect(flowState.viewport.zoom).toBeGreaterThanOrEqual(0.1);
    expect(flowState.viewport.zoom).toBeLessThan(0.11);
  });

  it("fitView resets the viewport", () => {
    flowState.viewport = { x: 50, y: 50, zoom: 2 };
    const { result } = renderHook(() => useEditorToolbar(), { wrapper: wrap(makeCtx()) });
    act(() => result.current.fitView());
    expect(flowState.viewport).toEqual({ x: 0, y: 0, zoom: 1 });
  });

  it("addNode appends a regular node positioned relative to the current viewport", () => {
    flowState.viewport = { x: 0, y: 0, zoom: 1 };
    const { result } = renderHook(() => useEditorToolbar(), { wrapper: wrap(makeCtx()) });
    act(() => result.current.addNode());
    expect(flowState.nodes).toHaveLength(1);
    expect(flowState.nodes[0].type).toBe("regular");
  });

  it("saveAndSendEvent triggers FLOW_DATA_SAVED via sendEvent", () => {
    const ctx = makeCtx();
    const { result } = renderHook(() => useEditorToolbar(), { wrapper: wrap(ctx) });
    act(() => result.current.enterEditMode());
    act(() => result.current.saveAndSendEvent());
    expect(ctx.sendEvent).toHaveBeenCalledWith({
      type: "FLOW_DATA_SAVED",
      payload: expect.objectContaining({
        data: expect.objectContaining({
          nodes: expect.any(Array),
          edges: expect.any(Array),
        }),
      }),
    });
  });

  it("setTool updates the tool", async () => {
    const { result } = renderHook(() => useEditorToolbar(), { wrapper: wrap(makeCtx()) });
    await act(async () => {
      result.current.setTool("pan");
      await Promise.resolve();
    });
    expect(toolState.tool).toBe("pan");
  });
});
