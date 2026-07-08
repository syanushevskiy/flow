import { describe, expect, it } from "vitest";
import { renderHook } from "@testing-library/react";
import type { NodeStatusCount } from "com.db.tws.xsight.flow.api";
import { useChangedCounts, useStatusTransition } from "../use-status-transition";

describe("useStatusTransition", () => {
  it("is not 'changed' on first render (a first paint is a state, not a change)", () => {
    const { result } = renderHook(({ v }) => useStatusTransition(v), {
      initialProps: { v: "failed" },
    });
    expect(result.current.changed).toBe(false);
    expect(result.current.previous).toBeUndefined();
  });

  it("reports changed + previous once the value moves", () => {
    const { result, rerender } = renderHook(({ v }) => useStatusTransition(v), {
      initialProps: { v: "running" },
    });
    rerender({ v: "failed" });
    expect(result.current.changed).toBe(true);
    expect(result.current.previous).toBe("running");
  });

  it("keeps 'changed' sticky while the value holds (so a flash survives re-renders)", () => {
    const { result, rerender } = renderHook(({ v }) => useStatusTransition(v), {
      initialProps: { v: "running" },
    });
    rerender({ v: "failed" });
    rerender({ v: "failed" }); // unrelated re-render, value unchanged
    expect(result.current.changed).toBe(true);
  });

  it("is idempotent: re-rendering with the same value never fabricates a change", () => {
    const { result, rerender } = renderHook(({ v }) => useStatusTransition(v), {
      initialProps: { v: "success" },
    });
    rerender({ v: "success" });
    rerender({ v: "success" });
    expect(result.current.changed).toBe(false);
  });

  it("treats undefined→status as a change (a node that had no ring now failed)", () => {
    const { result, rerender } = renderHook(({ v }) => useStatusTransition(v), {
      initialProps: { v: undefined as string | undefined },
    });
    rerender({ v: "failed" });
    expect(result.current.changed).toBe(true);
  });
});

const c = (entries: Array<[string, number]>): NodeStatusCount[] =>
  entries.map(([status, count]) => ({ status, count }));

describe("useChangedCounts", () => {
  it("first render: calm by default (cold load), flags all when `appeared` (live acquisition)", () => {
    const { result: cold } = renderHook(({ counts }) => useChangedCounts(counts), {
      initialProps: {
        counts: c([
          ["running", 3],
          ["failed", 1],
        ]),
      },
    });
    expect(cold.current.size).toBe(0);

    const { result: live } = renderHook(({ counts }) => useChangedCounts(counts, true), {
      initialProps: {
        counts: c([
          ["running", 3],
          ["failed", 1],
        ]),
      },
    });
    expect(live.current).toEqual(new Set(["running", "failed"]));
  });

  it("an order-only re-send of identical counts is not a change", () => {
    const { result, rerender } = renderHook(({ counts }) => useChangedCounts(counts), {
      initialProps: {
        counts: c([
          ["running", 3],
          ["success", 2],
        ]),
      },
    });
    rerender({
      counts: c([
        ["success", 2],
        ["running", 3],
      ]),
    });
    expect(result.current.size).toBe(0);
  });

  it("flags only the segment whose count moved", () => {
    const { result, rerender } = renderHook(({ counts }) => useChangedCounts(counts), {
      initialProps: {
        counts: c([
          ["running", 3],
          ["success", 2],
        ]),
      },
    });
    rerender({
      counts: c([
        ["running", 2],
        ["success", 3],
      ]),
    });
    expect(result.current.has("running")).toBe(true);
    expect(result.current.has("success")).toBe(true);

    rerender({
      counts: c([
        ["running", 2],
        ["success", 4],
      ]),
    });
    expect(result.current.has("success")).toBe(true);
    expect(result.current.has("running")).toBe(false); // held steady → no flash
  });

  it("flags a newly-appeared status", () => {
    const { result, rerender } = renderHook(({ counts }) => useChangedCounts(counts), {
      initialProps: { counts: c([["running", 3]]) },
    });
    rerender({
      counts: c([
        ["running", 2],
        ["failed", 1],
      ]),
    });
    expect(result.current.has("failed")).toBe(true);
  });

  it("does not re-fabricate changes on an unrelated re-render (same signature)", () => {
    const first = c([["running", 3]]);
    const { result, rerender } = renderHook(({ counts }) => useChangedCounts(counts), {
      initialProps: { counts: first },
    });
    // First render flags the appearance; a re-render with the SAME counts
    // must not recompute a fresh change set (it holds the appearance set,
    // but nothing new moved — the keyed segment doesn't remount).
    const afterAppear = result.current;
    rerender({ counts: c([["running", 3]]) }); // equal signature, new array
    expect(result.current).toBe(afterAppear);
  });
});
