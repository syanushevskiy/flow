import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, renderHook } from "@testing-library/react";
import { useEditorReceiver } from "../use-editor-receiver";
import { resetFlow, flowState } from "../../stores/flow.store";
import { resetEditor } from "../../stores/reset-editor";

beforeEach(() => {
  resetFlow();
  resetEditor();
});

afterEach(() => {
  vi.restoreAllMocks();
});

async function flushMessage(result: { current: ReturnType<typeof useEditorReceiver> }) {
  await act(async () => {
    window.dispatchEvent(
      new MessageEvent("message", {
        data: {
          type: "FLOW_DATA",
          payload: {
            data: {
              kind: "layout",
              nodes: [{ id: "a", type: "regular", title: "A", position: { x: 0, y: 0 }, data: {} }],
            },
          },
        },
        origin: window.location.origin,
      }),
    );
    await Promise.resolve();
  });
  return result.current;
}

describe("useEditorReceiver", () => {
  it("exposes sendEvent and an initially-null lastMessage", () => {
    const { result } = renderHook(() => useEditorReceiver());
    expect(typeof result.current.sendEvent).toBe("function");
    expect(result.current.lastMessage).toBeNull();
  });

  it("syncs flow state and surfaces the receiver after a FLOW_DATA message", async () => {
    const { result } = renderHook(() => useEditorReceiver());
    const ctx = await flushMessage(result);
    expect(flowState.nodes.map((n) => n.id)).toEqual(["a"]);
    expect(ctx.lastMessage?.type).toBe("FLOW_DATA");
    expect(ctx.receiver).not.toBeNull();
  });

  it("sendEvent routes through the underlying receiver service", async () => {
    const { result } = renderHook(() => useEditorReceiver());
    const ctx = await flushMessage(result);
    const spy = vi.spyOn(ctx.receiver!, "sendEvent");
    ctx.sendEvent({ type: "FLOW_LOADED", payload: { version: "0.0.1" } });
    expect(spy).toHaveBeenCalledWith({
      type: "FLOW_LOADED",
      payload: { version: "0.0.1" },
    });
  });

  it("accepts a custom allowedOrigins list without throwing", () => {
    const { result } = renderHook(() => useEditorReceiver(["https://approved.example.com"]));
    expect(typeof result.current.sendEvent).toBe("function");
  });

  it("unmount destroys the underlying receiver", async () => {
    const { result, unmount } = renderHook(() => useEditorReceiver());
    const ctx = await flushMessage(result);
    const destroy = vi.spyOn(ctx.receiver!, "destroy");
    unmount();
    expect(destroy).toHaveBeenCalled();
  });
});
