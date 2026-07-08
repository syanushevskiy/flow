import { describe, expect, it, vi } from "vitest";
import { executionStateSchema } from "com.db.tws.xsight.flow.schema";
import { sanitizeExecutionState } from "com.db.tws.xsight.flow.core";
import { multiContextFanOut } from "../examples/multi-context-fan-out";

const frames = multiContextFanOut.executionFrames!;
const focusFrames = multiContextFanOut.focusFrames!;
const GOOD_FRAMES = frames.slice(0, -1);
const BAD_FRAME = frames[frames.length - 1];
const RESTING = GOOD_FRAMES[GOOD_FRAMES.length - 1];
const NODE_IDS = multiContextFanOut.data.nodes.map((n) => n.id);
const EDGE_IDS = multiContextFanOut.data.edges.map((e) => e.id);

describe("multi-context fan-out example", () => {
  it("ships a revision, an aggregate timeline, and a focus journey per context", () => {
    expect(multiContextFanOut.revision).toBeTruthy();
    expect(frames.length).toBeGreaterThan(2);
    expect(focusFrames.length).toBeGreaterThan(0);
  });

  it.each(GOOD_FRAMES.map((f, i) => [i, f] as const))(
    "good frame %i validates against executionStateSchema",
    (_i, frame) => {
      const result = executionStateSchema.safeParse(frame);
      if (!result.success) {
        throw new Error(`frame failed schema: ${JSON.stringify(result.error.issues, null, 2)}`);
      }
      expect(result.success).toBe(true);
    },
  );

  it.each(focusFrames.map((f) => [f.focus!.contextId, f] as const))(
    "focus frame %s validates against executionStateSchema",
    (_id, frame) => {
      expect(executionStateSchema.safeParse(frame).success).toBe(true);
    },
  );

  it("every frame echoes the document revision (the editor's gate)", () => {
    for (const frame of [...frames, ...focusFrames]) {
      expect(frame.revision).toBe(multiContextFanOut.revision);
    }
  });

  it("frames reference only known node and edge ids", () => {
    for (const frame of [...GOOD_FRAMES, ...focusFrames]) {
      for (const nodeId of Object.keys(frame.nodes)) {
        expect(NODE_IDS).toContain(nodeId);
      }
      for (const edgeId of frame.focus?.traversedEdgeIds ?? []) {
        expect(EDGE_IDS).toContain(edgeId);
      }
    }
  });

  it("each context is UNIQUE to its node — a context id never appears under two nodes", () => {
    const nodeByContext = new Map<string, string>();
    for (const frame of GOOD_FRAMES) {
      for (const [nodeId, execution] of Object.entries(frame.nodes)) {
        for (const rowCtx of execution.preview ?? []) {
          const seen = nodeByContext.get(rowCtx.contextId);
          expect(
            seen === undefined || seen === nodeId,
            `context "${rowCtx.contextId}" appears on both "${seen}" and "${nodeId}"`,
          ).toBe(true);
          nodeByContext.set(rowCtx.contextId, nodeId);
        }
      }
    }
    // Sanity: the distinct id prefixes prove per-node namespaces exist.
    const prefixes = new Set([...nodeByContext.keys()].map((id) => id.split("-")[0]));
    expect(prefixes).toEqual(new Set(["pay", "txn", "stl", "rep"]));
  });

  it("nodes not yet run carry NO contexts on the aggregate view (unreached = absent)", () => {
    for (const frame of frames) {
      expect(frame.nodes["notify"]).toBeUndefined();
    }
    const first = frames[0].nodes;
    expect(first["check-dvp"]).toBeUndefined();
    expect(first["settle"]).toBeUndefined();
    expect(first["check-repatriation"]).toBeUndefined();
  });

  it("the aggregate timeline never carries focus — Play/Step stay aggregate", () => {
    for (const frame of frames) expect(frame.focus).toBeUndefined();
  });

  it("selectability depends only on contexts running through the node: counts ⇒ preview rows", () => {
    for (const frame of GOOD_FRAMES) {
      for (const [nodeId, execution] of Object.entries(frame.nodes)) {
        if (!execution.counts) continue;
        expect(execution.preview, `${nodeId} has counts but no preview rows`).toBeDefined();
        expect(execution.preview!.length).toBeGreaterThan(0);
      }
    }
  });

  it("Settle and the repatriation check each carry a failed context", () => {
    const settleStatuses = (RESTING.nodes["settle"].preview ?? []).map((r) => r.status);
    const repatStatuses = (RESTING.nodes["check-repatriation"].preview ?? []).map((r) => r.status);
    expect(settleStatuses).toContain("failed");
    expect(repatStatuses).toContain("failed");
    // Aggregate counts reflect the failures too (chip shows them first).
    expect(RESTING.nodes["settle"].counts).toContainEqual({ status: "failed", count: 1 });
    expect(RESTING.nodes["check-repatriation"].counts).toContainEqual({
      status: "failed",
      count: 1,
    });
  });

  it("every context shown at the resting frame has a matching focus journey (all clickable)", () => {
    const focusById = new Set(focusFrames.map((f) => f.focus!.contextId));
    for (const execution of Object.values(RESTING.nodes)) {
      for (const rowCtx of execution.preview ?? []) {
        expect(focusById.has(rowCtx.contextId), `no focus frame for ${rowCtx.contextId}`).toBe(
          true,
        );
      }
    }
  });

  it("in-flight journeys show a definite path with a running frontier and the road ahead dimmed", () => {
    // stl-3302 is running at Settle: path through the DVP check is definite,
    // Notify is absent (unreached) and its edge untraversed → dims.
    const settling = focusFrames.find((f) => f.focus?.contextId === "stl-3302")!;
    expect(settling.nodes["check-dvp"]).toEqual({ status: "success" });
    expect(settling.nodes["settle"]).toEqual({ status: "running" });
    expect(settling.nodes["notify"]).toBeUndefined();
    expect(settling.focus?.traversedEdgeIds).toEqual([
      "e-receive-split",
      "e-split-dvp",
      "e-dvp-settle",
    ]);
    expect(settling.focus?.traversedEdgeIds).not.toContain("e-settle-notify");
  });

  it("the non-DVP case takes the repatriation branch and leaves settle unreached", () => {
    const rep = focusFrames.find((f) => f.focus?.contextId === "rep-9001")!;
    expect(rep.focus?.traversedEdgeIds).toContain("e-dvp-repat");
    expect(rep.nodes["settle"]).toBeUndefined();
    expect(rep.focus?.traversedEdgeIds).not.toContain("e-dvp-settle");
  });

  it("the deliberately bad last frame is healed by sanitizeExecutionState, not fatal", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    try {
      const out = sanitizeExecutionState(BAD_FRAME, NODE_IDS, EDGE_IDS);

      expect(out.nodes["ghost"]).toBeUndefined(); // unknown node dropped
      expect(out.nodes["split-payments"].counts).toEqual([{ status: "success", count: 1 }]);
      expect(out.nodes["split-payments"].preview?.map((r) => r.contextId)).toEqual([
        "pay-8801",
        "pay-8802",
      ]);
      expect(out.nodes["check-dvp"].counts).toEqual([]); // non-integer dropped
      expect(warn).toHaveBeenCalledTimes(1);
    } finally {
      warn.mockRestore();
    }
  });
});
