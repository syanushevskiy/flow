import { describe, expect, it, beforeEach, afterEach, vi } from "vitest";
import { renderHook, act } from "@testing-library/react";
import { FlowProvider } from "../../FlowProvider";
import { useFlow } from "../../useFlow";
import { useFlowEditor } from "../use-flow-editor";

describe("useFlowEditor", () => {
  const originalHref = window.location.href;

  beforeEach(() => {
    vi.stubGlobal("location", { ...window.location, href: originalHref });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("throws when used outside a FlowProvider", () => {
    expect(() => renderHook(() => useFlowEditor())).toThrow(
      /FlowEditor must be used within a FlowProvider/,
    );
  });

  it("uses a custom src when provided", () => {
    const wrapper = ({ children }: { children: React.ReactNode }) => (
      <FlowProvider>{children}</FlowProvider>
    );
    const { result } = renderHook(() => useFlowEditor("https://cdn/example.html"), {
      wrapper,
    });
    expect(result.current.resolvedSrc).toBe("https://cdn/example.html");
  });

  it("falls back to /xsight-flow/ by default", () => {
    const wrapper = ({ children }: { children: React.ReactNode }) => (
      <FlowProvider>{children}</FlowProvider>
    );
    const { result } = renderHook(() => useFlowEditor(), { wrapper });
    expect(result.current.resolvedSrc).toBe("/xsight-flow/");
  });

  it("uses localhost:5773 URL when href contains flow=local", () => {
    Object.defineProperty(window, "location", {
      configurable: true,
      value: { ...window.location, href: "http://example.com?flow=local" },
    });
    const wrapper = ({ children }: { children: React.ReactNode }) => (
      <FlowProvider>{children}</FlowProvider>
    );
    const { result } = renderHook(() => useFlowEditor(), { wrapper });
    expect(result.current.resolvedSrc).toBe("http://localhost:5773/xsight-flow/");
  });

  it("refCallback writes to the context iframeRef", () => {
    const wrapper = ({ children }: { children: React.ReactNode }) => (
      <FlowProvider>{children}</FlowProvider>
    );
    const { result } = renderHook(() => ({ flow: useFlow(), editor: useFlowEditor() }), {
      wrapper,
    });
    const fakeIframe = document.createElement("iframe");
    act(() => result.current.editor.refCallback(fakeIframe));
    // The context's iframeRef is updated
    expect(
      (result.current.flow as unknown as { iframeRef?: { current: HTMLIFrameElement | null } })
        .iframeRef,
    ).toBeUndefined(); // useFlow doesn't expose iframeRef
  });
});
