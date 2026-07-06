import { describe, expect, it, vi } from "vitest";
import { act, renderHook } from "@testing-library/react";
import type { ReactNode } from "react";
import { FlowContext, type FlowContextValue } from "com.db.tws.xsight.flow.client";
import { progressWaveHierarchy } from "com.db.tws.xsight.flow.data-examples";
import { useServerControls, isAuthHeaderKey } from "../use-server-controls";

function makeWrapper(sendFlowData = vi.fn()) {
  const ctx: FlowContextValue = {
    sendFlowData,
    sendFlowDocument: vi.fn(),
    sendExecutionState: vi.fn(),
    lastEvent: null,
    isReady: true,
    iframeRef: { current: null },
  };
  return {
    sendFlowData,
    Wrapper: ({ children }: { children: ReactNode }) => (
      <FlowContext.Provider value={ctx}>{children}</FlowContext.Provider>
    ),
  };
}

function envelopeResponse(envelope: unknown, status = 200) {
  return new Response(JSON.stringify(envelope), {
    status,
    headers: { "content-type": "application/json" },
  });
}

describe("isAuthHeaderKey", () => {
  it.each(["Authorization", "X-API-Key", "X-Auth-Token", "secret-header", "MyPassword"])(
    "matches %s",
    (key) => {
      expect(isAuthHeaderKey(key)).toBe(true);
    },
  );

  it.each(["X-Tenant", "Content-Type", "Accept", ""])("does not match %s", (key) => {
    expect(isAuthHeaderKey(key)).toBe(false);
  });
});

describe("useServerControls", () => {
  it("starts with one blank header row and idle status", () => {
    const { Wrapper } = makeWrapper();
    const { result } = renderHook(() => useServerControls(), { wrapper: Wrapper });
    expect(result.current.url).toBe("");
    expect(result.current.headers).toHaveLength(1);
    expect(result.current.headers[0]).toMatchObject({ key: "", value: "" });
    expect(result.current.status).toEqual({ kind: "idle" });
  });

  it("addHeader appends a row with a unique id", () => {
    const { Wrapper } = makeWrapper();
    const { result } = renderHook(() => useServerControls(), { wrapper: Wrapper });
    act(() => result.current.addHeader());
    expect(result.current.headers).toHaveLength(2);
    expect(result.current.headers[0].id).not.toBe(result.current.headers[1].id);
  });

  it("removeHeader is a no-op when only one row remains", () => {
    const { Wrapper } = makeWrapper();
    const { result } = renderHook(() => useServerControls(), { wrapper: Wrapper });
    const onlyId = result.current.headers[0].id;
    act(() => result.current.removeHeader(onlyId));
    expect(result.current.headers).toHaveLength(1);
  });

  it("setHeaderAt mutates only the matching row", () => {
    const { Wrapper } = makeWrapper();
    const { result } = renderHook(() => useServerControls(), { wrapper: Wrapper });
    act(() => result.current.addHeader());
    const [first, second] = result.current.headers;
    act(() => result.current.setHeaderAt(first.id, { key: "Authorization", value: "Bearer x" }));
    expect(result.current.headers[0]).toMatchObject({ key: "Authorization", value: "Bearer x" });
    expect(result.current.headers[1]).toEqual(second);
  });

  it("handleLoad with empty URL sets an error status without calling fetch", async () => {
    const fetchImpl = vi.fn();
    const { Wrapper } = makeWrapper();
    const { result } = renderHook(() => useServerControls(fetchImpl), { wrapper: Wrapper });
    await act(async () => {
      await result.current.handleLoad();
    });
    expect(fetchImpl).not.toHaveBeenCalled();
    expect(result.current.status).toMatchObject({ kind: "error", message: "Enter a server URL" });
  });

  it("handleLoad happy path: loads, sends, sets success and lastLoaded", async () => {
    const fetchImpl = vi.fn().mockResolvedValue(
      envelopeResponse({
        data: progressWaveHierarchy.data,
        config: progressWaveHierarchy.config,
      }),
    );
    const { Wrapper, sendFlowData } = makeWrapper();
    const { result } = renderHook(() => useServerControls(fetchImpl), { wrapper: Wrapper });
    act(() => result.current.setUrl("https://mock.test/api/flow"));
    await act(async () => {
      await result.current.handleLoad();
    });
    expect(sendFlowData).toHaveBeenCalledWith(
      progressWaveHierarchy.data,
      progressWaveHierarchy.config,
    );
    expect(result.current.lastLoaded).toStrictEqual(progressWaveHierarchy.data);
    expect(result.current.status).toMatchObject({ kind: "success" });
  });

  it("forwards non-empty header rows and trims whitespace from keys", async () => {
    const fetchImpl = vi
      .fn()
      .mockResolvedValue(envelopeResponse({ data: progressWaveHierarchy.data }));
    const { Wrapper } = makeWrapper();
    const { result } = renderHook(() => useServerControls(fetchImpl), { wrapper: Wrapper });
    act(() => result.current.setUrl("https://x"));
    act(() =>
      result.current.setHeaderAt(result.current.headers[0].id, {
        key: "  Authorization  ",
        value: "Bearer z",
      }),
    );
    await act(async () => {
      await result.current.handleLoad();
    });
    expect(fetchImpl.mock.calls[0][1].headers).toEqual({ Authorization: "Bearer z" });
  });

  it("maps each FlowFetchError.kind to a distinct user-facing hint", async () => {
    const cases = [
      {
        body: { not: "an envelope" },
        status: 200,
        expectKind: "error" as const,
        match: /FlowDocument schema/,
      },
      {
        body: "denied",
        status: 401,
        expectKind: "error" as const,
        match: /HTTP 401/,
      },
    ];
    for (const c of cases) {
      const fetchImpl = vi
        .fn()
        .mockResolvedValue(new Response(JSON.stringify(c.body), { status: c.status }));
      const { Wrapper } = makeWrapper();
      const { result } = renderHook(() => useServerControls(fetchImpl), { wrapper: Wrapper });
      act(() => result.current.setUrl("https://x"));
      await act(async () => {
        await result.current.handleLoad();
      });
      expect(result.current.status.kind).toBe(c.expectKind);
      if (result.current.status.kind === "error") {
        expect(result.current.status.message).toMatch(c.match);
      }
    }
  });

  it("network error surfaces as a CORS hint", async () => {
    const fetchImpl = vi.fn().mockRejectedValue(new TypeError("offline"));
    const { Wrapper } = makeWrapper();
    const { result } = renderHook(() => useServerControls(fetchImpl), { wrapper: Wrapper });
    act(() => result.current.setUrl("https://x"));
    await act(async () => {
      await result.current.handleLoad();
    });
    expect(result.current.status).toMatchObject({
      kind: "error",
      message: expect.stringMatching(/CORS/),
    });
  });
});
