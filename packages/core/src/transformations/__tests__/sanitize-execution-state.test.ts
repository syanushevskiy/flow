import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { ExecutionState } from "com.db.tws.xsight.flow.api";
import { CONTEXT_PREVIEW_HARD_CAP, sanitizeExecutionState } from "../sanitize-execution-state";

const NODE_IDS = ["fetch", "split", "settle"];
const EDGE_IDS = ["e1", "e2"];

function state(partial: Partial<ExecutionState>): ExecutionState {
  return { revision: "rev-1", nodes: {}, ...partial };
}

let warnSpy: ReturnType<typeof vi.spyOn>;

beforeEach(() => {
  warnSpy = vi.spyOn(console, "warn").mockImplementation(() => {});
});

afterEach(() => {
  warnSpy.mockRestore();
});

describe("sanitizeExecutionState", () => {
  it("passes a clean snapshot through unchanged, without warning", () => {
    const input = state({
      nodes: {
        split: {
          counts: [
            { status: "success", count: 10 },
            { status: "failed", count: 5 },
          ],
          preview: [
            { contextId: "p-1", label: "Payment #1", status: "success", values: { amount: "10" } },
          ],
        },
      },
      focus: { contextId: "p-1", label: "Payment #1", traversedEdgeIds: ["e1"] },
    });

    const out = sanitizeExecutionState(input, NODE_IDS, EDGE_IDS);

    expect(out).toEqual(input);
    expect(warnSpy).not.toHaveBeenCalled();
  });

  it("does not mutate the input", () => {
    const input = state({
      nodes: {
        ghost: { counts: [{ status: "success", count: 1 }] },
        split: { preview: [{ contextId: "" } as never] },
      },
    });
    const snapshot = JSON.parse(JSON.stringify(input));

    sanitizeExecutionState(input, NODE_IDS, EDGE_IDS);

    expect(input).toEqual(snapshot);
  });

  it("drops entries for unknown node ids with one summary warning", () => {
    const out = sanitizeExecutionState(
      state({ nodes: { ghost: {}, split: { status: "running" } } }),
      NODE_IDS,
      EDGE_IDS,
    );

    expect(Object.keys(out.nodes)).toEqual(["split"]);
    expect(warnSpy).toHaveBeenCalledTimes(1);
    expect(String(warnSpy.mock.calls[0][0])).toContain('"ghost"');
  });

  it("drops a known node whose entry is not an object, labelled as malformed", () => {
    const out = sanitizeExecutionState(
      state({ nodes: { split: null as never, settle: { status: "running" } } }),
      NODE_IDS,
      EDGE_IDS,
    );

    expect(Object.keys(out.nodes)).toEqual(["settle"]);
    expect(String(warnSpy.mock.calls[0][0])).toContain('"split" (malformed entry)');
  });

  it("drops malformed counts entries but keeps valid ones", () => {
    const out = sanitizeExecutionState(
      state({
        nodes: {
          split: {
            counts: [
              { status: "success", count: 3 },
              { status: "", count: 1 },
              { status: "failed", count: -2 },
              { status: "running", count: 1.5 },
              { status: "running", count: Number.NaN },
              null as never,
            ],
          },
        },
      }),
      NODE_IDS,
      EDGE_IDS,
    );

    expect(out.nodes.split.counts).toEqual([{ status: "success", count: 3 }]);
    expect(warnSpy).toHaveBeenCalledTimes(1);
  });

  it("drops preview rows without a contextId and non-string values entries", () => {
    const out = sanitizeExecutionState(
      state({
        nodes: {
          split: {
            preview: [
              { contextId: "p-1", values: { ok: "yes", bad: 42 as never, worse: {} as never } },
              { contextId: "" },
              {} as never,
            ],
          },
        },
      }),
      NODE_IDS,
      EDGE_IDS,
    );

    expect(out.nodes.split.preview).toEqual([{ contextId: "p-1", values: { ok: "yes" } }]);
  });

  it("warns when counts or preview is not an array (dropped wholesale, never silently)", () => {
    const out = sanitizeExecutionState(
      state({ nodes: { split: { counts: "nope" as never, preview: {} as never } } }),
      NODE_IDS,
      EDGE_IDS,
    );

    expect(out.nodes.split.counts).toEqual([]);
    expect(out.nodes.split.preview).toEqual([]);
    expect(String(warnSpy.mock.calls[0][0])).toContain("counts is not an array");
    expect(String(warnSpy.mock.calls[0][0])).toContain("preview is not an array");
  });

  it("truncates preview to the hard cap", () => {
    const rows = Array.from({ length: CONTEXT_PREVIEW_HARD_CAP + 5 }, (_, i) => ({
      contextId: `p-${i}`,
    }));
    const out = sanitizeExecutionState(
      state({ nodes: { split: { preview: rows } } }),
      NODE_IDS,
      EDGE_IDS,
    );

    expect(out.nodes.split.preview).toHaveLength(CONTEXT_PREVIEW_HARD_CAP);
    expect(String(warnSpy.mock.calls[0][0])).toContain("truncated");
  });

  it("warns when preview exceeds sum(counts) but keeps the rows (counts win)", () => {
    const out = sanitizeExecutionState(
      state({
        nodes: {
          split: {
            counts: [{ status: "success", count: 1 }],
            preview: [{ contextId: "p-1" }, { contextId: "p-2" }],
          },
        },
      }),
      NODE_IDS,
      EDGE_IDS,
    );

    expect(out.nodes.split.preview).toHaveLength(2);
    expect(out.nodes.split.counts).toEqual([{ status: "success", count: 1 }]);
    expect(String(warnSpy.mock.calls[0][0])).toContain("exceeds sum(counts)");
  });

  it("leaves absent counts/preview absent rather than inventing empties", () => {
    const out = sanitizeExecutionState(
      state({ nodes: { split: { status: "running" } } }),
      NODE_IDS,
      EDGE_IDS,
    );

    expect(out.nodes.split).toEqual({ status: "running" });
    expect("counts" in out.nodes.split).toBe(false);
    expect("preview" in out.nodes.split).toBe(false);
  });

  it("drops focus lacking a contextId", () => {
    const out = sanitizeExecutionState(
      state({ focus: { contextId: "", label: "x", traversedEdgeIds: [] } }),
      NODE_IDS,
      EDGE_IDS,
    );

    expect(out.focus).toBeUndefined();
    expect(String(warnSpy.mock.calls[0][0])).toContain("focus dropped");
  });

  it("filters traversedEdgeIds to known edges and falls back label → contextId", () => {
    const out = sanitizeExecutionState(
      state({
        focus: {
          contextId: "p-7",
          label: undefined as never,
          traversedEdgeIds: ["e1", "nope", "e2", 3 as never],
        },
      }),
      NODE_IDS,
      EDGE_IDS,
    );

    expect(out.focus).toEqual({ contextId: "p-7", label: "p-7", traversedEdgeIds: ["e1", "e2"] });
    expect(String(warnSpy.mock.calls[0][0])).toContain("unknown traversedEdgeId");
  });

  it("preserves the revision echo verbatim", () => {
    const out = sanitizeExecutionState(state({ revision: "run-42@17" }), NODE_IDS, EDGE_IDS);
    expect(out.revision).toBe("run-42@17");
  });
});
