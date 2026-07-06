import { describe, expect, it, vi } from "vitest";
import { executionStateSchema } from "com.db.tws.xsight.flow.schema";
import { sanitizeExecutionState } from "com.db.tws.xsight.flow.core";
import { multiContextFanOut } from "../examples/multi-context-fan-out";

const frames = multiContextFanOut.executionFrames!;
const GOOD_FRAMES = frames.slice(0, -1);
const BAD_FRAME = frames[frames.length - 1];
const NODE_IDS = multiContextFanOut.data.nodes.map((n) => n.id);
const EDGE_IDS = multiContextFanOut.data.edges.map((e) => e.id);

describe("multi-context fan-out example", () => {
  it("ships a revision and a timeline (the replayer contract)", () => {
    expect(multiContextFanOut.revision).toBeTruthy();
    expect(frames.length).toBeGreaterThan(2);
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

  it("every frame echoes the document revision (the editor's gate)", () => {
    for (const frame of frames) {
      expect(frame.revision).toBe(multiContextFanOut.revision);
    }
  });

  it("good frames reference only known node and edge ids", () => {
    for (const frame of GOOD_FRAMES) {
      for (const nodeId of Object.keys(frame.nodes)) {
        expect(NODE_IDS).toContain(nodeId);
      }
      for (const edgeId of frame.focus?.traversedEdgeIds ?? []) {
        expect(EDGE_IDS).toContain(edgeId);
      }
    }
  });

  it("aggregate frames keep the split's population at 5 (counts sum stays honest)", () => {
    for (const frame of GOOD_FRAMES) {
      const counts = frame.nodes["split-payments"]?.counts;
      if (!counts) continue;
      expect(counts.reduce((sum, c) => sum + c.count, 0)).toBe(5);
    }
  });

  it("the focused frame answers p-4 and leaves the settle route unreached", () => {
    const focused = frames.find((f) => f.focus);
    expect(focused?.focus?.contextId).toBe("p-4");
    // Absent node = dimmed by the editor: the settle branch was not taken.
    expect(focused?.nodes["settle"]).toBeUndefined();
    expect(focused?.focus?.traversedEdgeIds).not.toContain("e-validate-settle");
  });

  it("the deliberately bad last frame is healed by sanitizeExecutionState, not fatal", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    try {
      const out = sanitizeExecutionState(BAD_FRAME, NODE_IDS, EDGE_IDS);

      expect(out.nodes["ghost"]).toBeUndefined(); // unknown node dropped
      // Only the one well-formed counts entry survives.
      expect(out.nodes["split-payments"].counts).toEqual([{ status: "success", count: 1 }]);
      // The contextId-less row is gone; the two valid rows remain.
      expect(out.nodes["split-payments"].preview?.map((r) => r.contextId)).toEqual(["p-1", "p-2"]);
      // Non-integer count dropped.
      expect(out.nodes["validate"].counts).toEqual([]);
      // Exactly one summary warning for the whole mess.
      expect(warn).toHaveBeenCalledTimes(1);
    } finally {
      warn.mockRestore();
    }
  });
});
