import { describe, expect, it, afterEach, vi } from "vitest";
import { act, render, renderHook } from "@testing-library/react";
import type { FlowEvent } from "com.db.tws.xsight.flow.api";
import { useFlowMessaging } from "../use-flow-messaging";

afterEach(() => {
  vi.restoreAllMocks();
});

describe("useFlowMessaging", () => {
  it("isReady becomes true on FLOW_LOADED and lastEvent is set", async () => {
    const { result } = renderHook(() => useFlowMessaging());

    await act(async () => {
      window.dispatchEvent(
        new MessageEvent("message", {
          data: { type: "FLOW_LOADED", payload: { version: "0.0.1" } } satisfies FlowEvent,
          origin: window.location.origin,
        }),
      );
      await Promise.resolve();
    });

    expect(result.current.isReady).toBe(true);
    expect(result.current.lastEvent?.type).toBe("FLOW_LOADED");
  });

  it("ignores messages from origins outside allowedOrigins", async () => {
    const { result } = renderHook(() => useFlowMessaging(["https://approved.example.com"]));

    await act(async () => {
      window.dispatchEvent(
        new MessageEvent("message", {
          data: { type: "FLOW_LOADED", payload: { version: "0.0.1" } } satisfies FlowEvent,
          origin: "https://attacker.example.com",
        }),
      );
      await Promise.resolve();
    });

    expect(result.current.lastEvent).toBeNull();
    expect(result.current.isReady).toBe(false);
  });

  it("ignores messages without a type field", async () => {
    const { result } = renderHook(() => useFlowMessaging());

    await act(async () => {
      window.dispatchEvent(
        new MessageEvent("message", {
          data: { notAType: true },
          origin: window.location.origin,
        }),
      );
      await Promise.resolve();
    });

    expect(result.current.lastEvent).toBeNull();
  });

  it("records non-FLOW_LOADED events without flipping isReady", async () => {
    const { result } = renderHook(() => useFlowMessaging());

    await act(async () => {
      window.dispatchEvent(
        new MessageEvent("message", {
          data: { type: "NODE_CLOSE", payload: { nodeId: "x" } } as FlowEvent,
          origin: window.location.origin,
        }),
      );
      await Promise.resolve();
    });

    expect(result.current.isReady).toBe(false);
    expect(result.current.lastEvent?.type).toBe("NODE_CLOSE");
  });

  it("sendFlowData is a no-op when the iframe has no contentWindow", () => {
    const { result } = renderHook(() => useFlowMessaging());
    expect(() =>
      result.current.sendFlowData({
        kind: "layout",
        nodes: [],
        edges: [],
        viewport: { x: 0, y: 0, zoom: 1 },
      }),
    ).not.toThrow();
  });

  it("sendFlowData posts to contentWindow with '*' when no allowedOrigins are configured", () => {
    const postMessage = vi.fn();
    const { result } = renderHook(() => useFlowMessaging([]));

    const fakeIframe = { contentWindow: { postMessage } } as unknown as HTMLIFrameElement;
    (result.current.iframeRef as React.MutableRefObject<HTMLIFrameElement | null>).current =
      fakeIframe;

    result.current.sendFlowData({
      kind: "layout",
      nodes: [],
      edges: [],
      viewport: { x: 0, y: 0, zoom: 1 },
    });

    expect(postMessage).toHaveBeenCalledWith(expect.objectContaining({ type: "FLOW_DATA" }), "*");
  });

  it("sendFlowData posts once per allowedOrigin", () => {
    const postMessage = vi.fn();
    const origins = ["https://a.example.com", "https://b.example.com"];
    const { result } = renderHook(() => useFlowMessaging(origins));

    const fakeIframe = { contentWindow: { postMessage } } as unknown as HTMLIFrameElement;
    (result.current.iframeRef as React.MutableRefObject<HTMLIFrameElement | null>).current =
      fakeIframe;

    result.current.sendFlowData({
      kind: "layout",
      nodes: [],
      edges: [],
      viewport: { x: 0, y: 0, zoom: 1 },
    });

    expect(postMessage).toHaveBeenCalledTimes(2);
    expect(postMessage).toHaveBeenNthCalledWith(1, expect.any(Object), origins[0]);
    expect(postMessage).toHaveBeenNthCalledWith(2, expect.any(Object), origins[1]);
  });

  it("unmounting removes the window message listener", async () => {
    const { unmount, result } = renderHook(() => useFlowMessaging());
    unmount();

    await act(async () => {
      window.dispatchEvent(
        new MessageEvent("message", {
          data: { type: "FLOW_LOADED", payload: { version: "0.0.1" } } satisfies FlowEvent,
          origin: window.location.origin,
        }),
      );
      await Promise.resolve();
    });

    expect(result.current.isReady).toBe(false);
  });

  it("renders inside a component without throwing", () => {
    function Harness() {
      useFlowMessaging();
      return null;
    }
    expect(() => render(<Harness />)).not.toThrow();
  });
});
