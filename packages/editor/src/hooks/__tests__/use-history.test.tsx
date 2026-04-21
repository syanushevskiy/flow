import { beforeEach, describe, expect, it } from "vitest";
import { act, renderHook } from "@testing-library/react";
import { useHistory } from "../use-history";
import { historyState, pushHistory } from "../../stores/history.store";

beforeEach(() => {
  historyState.past = [];
  historyState.future = [];
});

describe("useHistory", () => {
  it("canUndo=false and canRedo=false when both stacks are empty", () => {
    const { result } = renderHook(() => useHistory());
    expect(result.current.canUndo).toBe(false);
    expect(result.current.canRedo).toBe(false);
  });

  it("canUndo=true after a pushHistory", () => {
    pushHistory({ type: "ADD_NODE", data: {}, timestamp: 1 });
    const { result } = renderHook(() => useHistory());
    expect(result.current.canUndo).toBe(true);
  });

  it("undo moves the entry to the future stack", () => {
    pushHistory({ type: "ADD_NODE", data: {}, timestamp: 1 });
    const { result } = renderHook(() => useHistory());
    act(() => result.current.undo());
    expect(historyState.past).toHaveLength(0);
    expect(historyState.future).toHaveLength(1);
  });

  it("redo moves the entry back to the past stack", () => {
    pushHistory({ type: "ADD_NODE", data: {}, timestamp: 1 });
    const { result } = renderHook(() => useHistory());
    act(() => result.current.undo());
    act(() => result.current.redo());
    expect(historyState.past).toHaveLength(1);
    expect(historyState.future).toHaveLength(0);
  });
});
