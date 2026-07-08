import { describe, expect, it, vi } from "vitest";
import { act, renderHook } from "@testing-library/react";
import type { ReactNode } from "react";
import { FlowContext, type FlowContextValue } from "com.db.tws.xsight.flow.client";
import type { ExecutionState, FlowEvent } from "com.db.tws.xsight.flow.api";
import type { FlowDataExample } from "com.db.tws.xsight.flow.data-examples";
import { useExecutionReplayer } from "../use-execution-replayer";

const REVISION = "run-1@1";

const frame = (partial: Partial<ExecutionState>): ExecutionState => ({
  revision: REVISION,
  nodes: {},
  ...partial,
});

const FRAMES: ExecutionState[] = [
  frame({ nodes: { split: { counts: [{ status: "running", count: 3 }] } } }),
  frame({ nodes: { split: { counts: [{ status: "success", count: 3 }] } } }),
];

const FOCUS_FRAMES: ExecutionState[] = [
  frame({
    nodes: { split: { status: "success" } },
    focus: { contextId: "p-2", label: "Payment #2", traversedEdgeIds: [] },
  }),
  frame({
    nodes: { split: { status: "running" } },
    focus: { contextId: "p-3", label: "Payment #3", traversedEdgeIds: [] },
  }),
];

const EXAMPLE: FlowDataExample = {
  name: "Fan-out",
  description: "test",
  data: { nodes: [], edges: [] },
  revision: REVISION,
  executionFrames: FRAMES,
  focusFrames: FOCUS_FRAMES,
};

function makeWrapper(lastEvent: FlowEvent | null = null) {
  const sendExecutionState = vi.fn();
  const ctx: FlowContextValue = {
    sendFlowData: vi.fn(),
    sendFlowDocument: vi.fn(),
    sendExecutionState,
    lastEvent,
    isReady: true,
    iframeRef: { current: null },
  };
  return {
    sendExecutionState,
    Wrapper: ({ children }: { children: ReactNode }) => (
      <FlowContext.Provider value={ctx}>{children}</FlowContext.Provider>
    ),
  };
}

describe("useExecutionReplayer", () => {
  it("is unavailable without frames", () => {
    const { Wrapper } = makeWrapper();
    // A frameless example also carries no revision — the FlowDataExample
    // union makes frames-without-revision (and vice versa) a type error.
    const { result } = renderHook(
      () =>
        useExecutionReplayer({
          name: EXAMPLE.name,
          description: EXAMPLE.description,
          data: EXAMPLE.data,
        }),
      { wrapper: Wrapper },
    );
    expect(result.current.available).toBe(false);
  });

  it("Step sends frames in order", () => {
    const { Wrapper, sendExecutionState } = makeWrapper();
    const { result } = renderHook(() => useExecutionReplayer(EXAMPLE), { wrapper: Wrapper });

    act(() => result.current.onStep());
    act(() => result.current.onStep());

    expect(sendExecutionState).toHaveBeenNthCalledWith(1, FRAMES[0]);
    expect(sendExecutionState).toHaveBeenNthCalledWith(2, FRAMES[1]);
    expect(result.current.frameIndex).toBe(1);
  });

  it("Reset sends an empty snapshot — snapshot-replace IS the clear", () => {
    const { Wrapper, sendExecutionState } = makeWrapper();
    const { result } = renderHook(() => useExecutionReplayer(EXAMPLE), { wrapper: Wrapper });

    act(() => result.current.onStep());
    act(() => result.current.onReset());

    expect(sendExecutionState).toHaveBeenLastCalledWith({ revision: REVISION, nodes: {} });
    expect(result.current.frameIndex).toBe(-1);
  });

  it("autoplay walks the timeline and stops at the end", () => {
    vi.useFakeTimers();
    try {
      const { Wrapper, sendExecutionState } = makeWrapper();
      const { result } = renderHook(() => useExecutionReplayer(EXAMPLE), { wrapper: Wrapper });

      act(() => result.current.onPlayPause());
      act(() => void vi.advanceTimersByTime(1500));
      act(() => void vi.advanceTimersByTime(1500));

      expect(sendExecutionState).toHaveBeenCalledTimes(2);
      expect(result.current.playing).toBe(false);
      expect(result.current.atEnd).toBe(true);
    } finally {
      vi.useRealTimers();
    }
  });

  it("CONTEXT_SELECTED answers with the matching focusFrames entry — any context is enterable", () => {
    for (const [contextId, expected] of [
      ["p-2", FOCUS_FRAMES[0]],
      ["p-3", FOCUS_FRAMES[1]],
    ] as const) {
      const { Wrapper, sendExecutionState } = makeWrapper({
        type: "CONTEXT_SELECTED",
        payload: { nodeId: "split", contextId },
      } satisfies FlowEvent);
      renderHook(() => useExecutionReplayer(EXAMPLE), { wrapper: Wrapper });

      expect(sendExecutionState).toHaveBeenCalledWith(expected);
    }
  });

  it("a focus detour never advances the aggregate timeline position", () => {
    const { Wrapper } = makeWrapper({
      type: "CONTEXT_SELECTED",
      payload: { nodeId: "split", contextId: "p-2" },
    } satisfies FlowEvent);
    const { result } = renderHook(() => useExecutionReplayer(EXAMPLE), { wrapper: Wrapper });

    expect(result.current.frameIndex).toBe(-1);
  });

  it("CONTEXT_BACK answers with the latest aggregate frame", () => {
    const { Wrapper, sendExecutionState } = makeWrapper({
      type: "CONTEXT_BACK",
      payload: { contextId: "p-2" },
    } satisfies FlowEvent);
    renderHook(() => useExecutionReplayer(EXAMPLE), { wrapper: Wrapper });

    expect(sendExecutionState).toHaveBeenCalledWith(FRAMES[1]);
  });
});
