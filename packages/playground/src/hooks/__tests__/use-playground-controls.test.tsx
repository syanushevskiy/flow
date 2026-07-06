import { describe, expect, it, vi } from "vitest";
import { act, renderHook } from "@testing-library/react";
import type { ReactNode } from "react";
import { FlowContext, type FlowContextValue } from "com.db.tws.xsight.flow.client";
import type { FlowEvent } from "com.db.tws.xsight.flow.api";
import { usePlaygroundControls } from "../use-playground-controls";

function makeWrapper({
  sendFlowDocument = vi.fn(),
  lastEvent = null as FlowEvent | null,
}: { sendFlowDocument?: ReturnType<typeof vi.fn>; lastEvent?: FlowEvent | null } = {}) {
  const ctx: FlowContextValue = {
    sendFlowData: vi.fn(),
    sendFlowDocument,
    sendExecutionState: vi.fn(),
    lastEvent,
    isReady: true,
    iframeRef: { current: null },
  };
  return {
    sendFlowDocument,
    Wrapper: ({ children }: { children: ReactNode }) => (
      <FlowContext.Provider value={ctx}>{children}</FlowContext.Provider>
    ),
  };
}

describe("usePlaygroundControls — subflow round trip", () => {
  it("Send: dispatches the selected example with no parent reference", () => {
    const { Wrapper, sendFlowDocument } = makeWrapper();
    const { result } = renderHook(() => usePlaygroundControls(), { wrapper: Wrapper });
    // Complex Workflow is first in allExamples after the recent reorder.
    act(() => result.current.handleSend());
    expect(sendFlowDocument).toHaveBeenCalledTimes(1);
    expect(sendFlowDocument.mock.calls[0][0].parent).toBeUndefined();
  });

  it("NODE_OPEN_CLICK: re-sends the matching subflow example with parent = current (after simulated latency)", () => {
    vi.useFakeTimers();
    try {
      const sendFlowDocument = vi.fn();
      let lastEvent: FlowEvent | null = null;
      const ctx = (): FlowContextValue => ({
        sendFlowData: vi.fn(),
        sendFlowDocument,
        sendExecutionState: vi.fn(),
        lastEvent,
        isReady: true,
        iframeRef: { current: null },
      });
      const Wrapper = ({ children }: { children: ReactNode }) => (
        <FlowContext.Provider value={ctx()}>{children}</FlowContext.Provider>
      );

      const { result, rerender } = renderHook(() => usePlaygroundControls(), { wrapper: Wrapper });
      act(() => result.current.handleSend()); // sends Complex Workflow as root

      sendFlowDocument.mockClear();
      lastEvent = {
        type: "NODE_OPEN_CLICK",
        payload: { nodeId: "ticket-detail", subflowId: "complex-subflow" },
      } satisfies FlowEvent;
      rerender();

      // Subflow round trip is deferred by SUBFLOW_SIMULATED_LATENCY_MS
      // — nothing should have been sent yet.
      expect(sendFlowDocument).not.toHaveBeenCalled();
      act(() => {
        vi.advanceTimersByTime(2000);
      });

      expect(sendFlowDocument).toHaveBeenCalled();
      // Assert the parent on the most recent call — call-count is unstable
      // under React's effect re-runs but the semantics must hold every time.
      expect(sendFlowDocument.mock.calls.at(-1)![0].parent).toEqual({
        name: "Complex Workflow",
        flowId: "complex-workflow",
      });
    } finally {
      vi.useRealTimers();
    }
  });

  it("FLOW_BACK: re-sends the named example with no parent (after simulated latency)", () => {
    vi.useFakeTimers();
    try {
      const sendFlowDocument = vi.fn();
      const { Wrapper } = makeWrapper({
        sendFlowDocument,
        lastEvent: {
          type: "FLOW_BACK",
          payload: { flowId: "complex-workflow" },
        } satisfies FlowEvent,
      });
      renderHook(() => usePlaygroundControls(), { wrapper: Wrapper });
      expect(sendFlowDocument).not.toHaveBeenCalled();
      act(() => {
        vi.advanceTimersByTime(2000);
      });
      expect(sendFlowDocument).toHaveBeenCalled();
      expect(sendFlowDocument.mock.calls.at(-1)![0].parent).toBeUndefined();
    } finally {
      vi.useRealTimers();
    }
  });

  it("ignores events whose target id is not a registered example", () => {
    const sendFlowDocument = vi.fn();
    const { Wrapper } = makeWrapper({
      sendFlowDocument,
      lastEvent: {
        type: "NODE_OPEN_CLICK",
        payload: { nodeId: "x", subflowId: "no-such-flow" },
      } satisfies FlowEvent,
    });
    renderHook(() => usePlaygroundControls(), { wrapper: Wrapper });
    expect(sendFlowDocument).not.toHaveBeenCalled();
  });
});
