import { beforeEach, describe, expect, it, vi } from "vitest";
import { act, renderHook } from "@testing-library/react";
import type { EditorContextValue } from "../../providers/editor.provider";
import { EditorContext } from "../../providers/editor.provider";
import { useNodeActionCallbacks } from "../use-node-action-callbacks";
import { resetEditor } from "../../stores/reset-editor";
import { setMode } from "../../stores/tool.store";
import { setRingType } from "../../stores/ui-prefs.store";
import { flowState, resetFlow } from "../../stores/flow.store";
import { historyState } from "../../stores/history.store";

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

describe("useNodeActionCallbacks", () => {
  it("passes through mode and ringType from stores", () => {
    setMode("edit");
    setRingType("inset");
    const { result } = renderHook(() => useNodeActionCallbacks(), {
      wrapper: wrap(makeCtx()),
    });
    expect(result.current.mode).toBe("edit");
    expect(result.current.ringType).toBe("inset");
  });

  it("emits NODE_SETTINGS_CLICK on onSettingsClick", () => {
    const ctx = makeCtx();
    const { result } = renderHook(() => useNodeActionCallbacks(), {
      wrapper: wrap(ctx),
    });
    result.current.onSettingsClick?.("n1");
    expect(ctx.sendEvent).toHaveBeenCalledWith({
      type: "NODE_SETTINGS_CLICK",
      payload: { nodeId: "n1" },
    });
  });

  it.each([
    ["onLinkStageClick", "NODE_LINK_STAGE_CLICK"],
    ["onDisplayClick", "NODE_DISPLAY_CLICK"],
    ["onSubmitClick", "NODE_SUBMIT_CLICK"],
    ["onMonitorClick", "NODE_MONITOR_CLICK"],
  ] as const)("emits %s event", (method, expectedType) => {
    const ctx = makeCtx();
    const { result } = renderHook(() => useNodeActionCallbacks(), {
      wrapper: wrap(ctx),
    });
    (result.current[method] as (nodeId: string) => void)?.("n1");
    expect(ctx.sendEvent).toHaveBeenCalledWith({
      type: expectedType,
      payload: { nodeId: "n1" },
    });
  });

  it("emits NODE_ACTION_CLICK with nodeId and actionId", () => {
    const ctx = makeCtx();
    const { result } = renderHook(() => useNodeActionCallbacks(), {
      wrapper: wrap(ctx),
    });
    result.current.onActionClick?.("n1", "runit");
    expect(ctx.sendEvent).toHaveBeenCalledWith({
      type: "NODE_ACTION_CLICK",
      payload: { nodeId: "n1", actionId: "runit" },
    });
  });

  it("onClose in edit mode calls deleteNodeWithHistory and records history", () => {
    flowState.nodes = [{ id: "a", type: "regular", position: { x: 0, y: 0 }, data: {} }];
    setMode("edit");
    const ctx = makeCtx();
    const { result } = renderHook(() => useNodeActionCallbacks(), {
      wrapper: wrap(ctx),
    });
    result.current.onClose?.("a");
    expect(flowState.nodes).toHaveLength(0);
    expect(historyState.past).toHaveLength(1);
    expect(ctx.sendEvent).not.toHaveBeenCalled();
  });

  it("onClose in non-edit mode emits NODE_CLOSE event", () => {
    const ctx = makeCtx();
    const { result } = renderHook(() => useNodeActionCallbacks(), {
      wrapper: wrap(ctx),
    });
    result.current.onClose?.("a");
    expect(ctx.sendEvent).toHaveBeenCalledWith({
      type: "NODE_CLOSE",
      payload: { nodeId: "a" },
    });
  });

  it("editing callbacks wire into the edit-mode store", async () => {
    const { result } = renderHook(() => useNodeActionCallbacks(), {
      wrapper: wrap(makeCtx()),
    });
    await act(async () => {
      result.current.onTitleDoubleClick?.("n1");
      await Promise.resolve();
    });
    expect(result.current.editingNodeId).toBe("n1");
    expect(result.current.editingField).toBe("title");

    await act(async () => {
      result.current.onSubtitleDoubleClick?.("n1");
      await Promise.resolve();
    });
    expect(result.current.editingField).toBe("subTitle");
  });

  it("onTitleChange / onSubtitleChange update node fields", () => {
    flowState.nodes = [
      { id: "a", type: "regular", title: "Old", position: { x: 0, y: 0 }, data: {} },
    ];
    const { result } = renderHook(() => useNodeActionCallbacks(), {
      wrapper: wrap(makeCtx()),
    });
    result.current.onTitleChange?.("a", "New");
    expect(flowState.nodes[0].title).toBe("New");
    expect(flowState.nodes[0].data.title).toBe("New");
    result.current.onSubtitleChange?.("a", "Sub");
    expect(flowState.nodes[0].subTitle).toBe("Sub");
    expect(flowState.nodes[0].data.subTitle).toBe("Sub");
  });

  it("onEditBlur clears editing state", async () => {
    const { result } = renderHook(() => useNodeActionCallbacks(), {
      wrapper: wrap(makeCtx()),
    });
    await act(async () => {
      result.current.onTitleDoubleClick?.("n1");
      await Promise.resolve();
    });
    await act(async () => {
      result.current.onEditBlur?.();
      await Promise.resolve();
    });
    expect(result.current.editingNodeId).toBeNull();
  });

  it("works without an EditorContext (sendEvent is a no-op)", () => {
    const { result } = renderHook(() => useNodeActionCallbacks());
    expect(() => result.current.onSettingsClick?.("n1")).not.toThrow();
  });

  it("ringType is undefined when the store has null", () => {
    setRingType(null);
    const { result } = renderHook(() => useNodeActionCallbacks(), {
      wrapper: wrap(makeCtx()),
    });
    expect(result.current.ringType).toBeUndefined();
  });
});
