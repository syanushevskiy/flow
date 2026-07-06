import { describe, expect, it } from "vitest";
import { executionStateSchema } from "../flow-document.schema";

/**
 * Shape suite for the `EXECUTION_STATE` payload schema. The schema
 * validates types only; semantic repair (negative counts, unknown ids,
 * preview caps) belongs to `sanitizeExecutionState` in `core` — so a
 * negative count is *accepted* here and dropped there.
 */
describe("executionStateSchema", () => {
  it("accepts a full aggregate snapshot", () => {
    expect(
      executionStateSchema.safeParse({
        revision: "run-42@17",
        nodes: {
          split: {
            counts: [
              { status: "success", count: 10 },
              { status: "failed", count: 5 },
            ],
            preview: [
              {
                contextId: "p-1",
                label: "Payment #1",
                status: "failed",
                values: { amount: "10.00", iban: "DE89…" },
              },
            ],
          },
        },
      }).success,
    ).toBe(true);
  });

  it("accepts a focused snapshot with traversed edges", () => {
    expect(
      executionStateSchema.safeParse({
        revision: "run-42@17",
        nodes: { split: { status: "failed" } },
        focus: { contextId: "p-1", label: "Payment #1", traversedEdgeIds: ["e1", "e2"] },
      }).success,
    ).toBe(true);
  });

  it("accepts an empty nodes map (a run that has not reached any node)", () => {
    expect(executionStateSchema.safeParse({ revision: "r", nodes: {} }).success).toBe(true);
  });

  it("rejects a snapshot without revision or without nodes", () => {
    expect(executionStateSchema.safeParse({ nodes: {} }).success).toBe(false);
    expect(executionStateSchema.safeParse({ revision: "r" }).success).toBe(false);
  });

  it("rejects malformed counts and preview shapes", () => {
    const withNode = (execution: unknown) => ({ revision: "r", nodes: { split: execution } });

    expect(
      executionStateSchema.safeParse(withNode({ counts: [{ status: "success" }] })).success,
    ).toBe(false);
    expect(
      executionStateSchema.safeParse(withNode({ counts: [{ status: 1, count: 1 }] })).success,
    ).toBe(false);
    expect(executionStateSchema.safeParse(withNode({ preview: [{ label: "x" }] })).success).toBe(
      false,
    );
    expect(
      executionStateSchema.safeParse(withNode({ preview: [{ contextId: "p", values: { a: 1 } }] }))
        .success,
    ).toBe(false);
  });

  it("accepts semantically-bad-but-well-typed values (sanitize's job, not the schema's)", () => {
    expect(
      executionStateSchema.safeParse({
        revision: "r",
        nodes: { split: { counts: [{ status: "success", count: -3 }] } },
      }).success,
    ).toBe(true);
  });

  it("rejects a focus missing label or with non-string edge ids", () => {
    const base = { revision: "r", nodes: {} };

    expect(
      executionStateSchema.safeParse({
        ...base,
        focus: { contextId: "p-1", traversedEdgeIds: [] },
      }).success,
    ).toBe(false);
    expect(
      executionStateSchema.safeParse({
        ...base,
        focus: { contextId: "p-1", label: "P1", traversedEdgeIds: [7] },
      }).success,
    ).toBe(false);
  });
});
