import { afterEach, describe, expect, it, vi } from "vitest";
import type { FlowMessage } from "com.db.tws.xsight.flow.api";
import { MessageReceiverService } from "../message-receiver.service";

afterEach(() => {
  vi.restoreAllMocks();
});

const validMessage: FlowMessage = {
  type: "FLOW_DATA",
  payload: { data: { kind: "layout", nodes: [] } },
};

describe("MessageReceiverService.onMessage", () => {
  it("calls the callback when a valid message arrives from an allowed origin", () => {
    const cb = vi.fn();
    const svc = new MessageReceiverService({ allowedOrigins: [window.location.origin] });
    svc.onMessage(cb);

    window.dispatchEvent(
      new MessageEvent("message", { data: validMessage, origin: window.location.origin }),
    );

    expect(cb).toHaveBeenCalledTimes(1);
    svc.destroy();
  });

  it("rejects messages from disallowed origins and logs a warning", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const cb = vi.fn();
    const svc = new MessageReceiverService({
      allowedOrigins: ["https://approved.example.com"],
    });
    svc.onMessage(cb);

    window.dispatchEvent(
      new MessageEvent("message", {
        data: validMessage,
        origin: "https://attacker.example.com",
      }),
    );

    expect(cb).not.toHaveBeenCalled();
    expect(warn).toHaveBeenCalled();
    svc.destroy();
  });

  it("accepts any origin when allowedOrigins is empty", () => {
    const cb = vi.fn();
    const svc = new MessageReceiverService({ allowedOrigins: [] });
    svc.onMessage(cb);

    window.dispatchEvent(
      new MessageEvent("message", {
        data: validMessage,
        origin: "https://anything.example.com",
      }),
    );

    expect(cb).toHaveBeenCalledTimes(1);
    svc.destroy();
  });

  it("silently drops messages that fail schema validation", () => {
    const cb = vi.fn();
    const svc = new MessageReceiverService({ allowedOrigins: [window.location.origin] });
    svc.onMessage(cb);

    window.dispatchEvent(
      new MessageEvent("message", {
        data: { type: "FLOW_DATA", payload: { data: { kind: "bogus", nodes: [] } } },
        origin: window.location.origin,
      }),
    );

    expect(cb).not.toHaveBeenCalled();
    svc.destroy();
  });

  it("onMessage returns a cleanup function that stops further delivery", () => {
    const cb = vi.fn();
    const svc = new MessageReceiverService({ allowedOrigins: [window.location.origin] });
    const cleanup = svc.onMessage(cb);

    cleanup();

    window.dispatchEvent(
      new MessageEvent("message", { data: validMessage, origin: window.location.origin }),
    );
    expect(cb).not.toHaveBeenCalled();
  });

  it("destroy() tears down the listener and is safe to call twice", () => {
    const cb = vi.fn();
    const svc = new MessageReceiverService({ allowedOrigins: [window.location.origin] });
    svc.onMessage(cb);
    svc.destroy();
    svc.destroy();

    window.dispatchEvent(
      new MessageEvent("message", { data: validMessage, origin: window.location.origin }),
    );
    expect(cb).not.toHaveBeenCalled();
  });
});

describe("MessageReceiverService.sendEvent", () => {
  it("is a no-op when window.parent === window (top frame)", () => {
    const svc = new MessageReceiverService({ allowedOrigins: [] });
    expect(() =>
      svc.sendEvent({ type: "FLOW_LOADED", payload: { version: "0.0.1" } }),
    ).not.toThrow();
  });

  it("posts to parent with '*' when allowedOrigins is empty", () => {
    const postMessage = vi.fn();
    Object.defineProperty(window, "parent", {
      configurable: true,
      value: { postMessage, self: {} },
    });

    const svc = new MessageReceiverService({ allowedOrigins: [] });
    svc.sendEvent({ type: "FLOW_LOADED", payload: { version: "0.0.1" } });

    expect(postMessage).toHaveBeenCalledWith(expect.objectContaining({ type: "FLOW_LOADED" }), "*");
  });

  it("posts once per allowed origin", () => {
    const postMessage = vi.fn();
    Object.defineProperty(window, "parent", {
      configurable: true,
      value: { postMessage, self: {} },
    });

    const origins = ["https://a.example.com", "https://b.example.com"];
    const svc = new MessageReceiverService({ allowedOrigins: origins });
    svc.sendEvent({ type: "FLOW_LOADED", payload: { version: "0.0.1" } });

    expect(postMessage).toHaveBeenCalledTimes(2);
    expect(postMessage).toHaveBeenNthCalledWith(1, expect.any(Object), origins[0]);
    expect(postMessage).toHaveBeenNthCalledWith(2, expect.any(Object), origins[1]);
  });
});
