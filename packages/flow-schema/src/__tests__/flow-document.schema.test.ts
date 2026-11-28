import { describe, expect, it } from "vitest";
import { flowDocumentSchema } from "../flow-document.schema";

/**
 * Negative-case suite for the canonical schema. The cross-example
 * positive sweep ("every shipped example is a valid FlowDocument")
 * lives in `flow-data-examples` so this package keeps zero workspace
 * deps beyond `core`.
 *
 * Each negative case supplies a valid `edges: []` so the asserted defect
 * is the *only* reason the document is rejected — `edges` is required, so
 * omitting it would mask the field under test.
 */
describe("flowDocumentSchema (negative cases)", () => {
  it("accepts a minimal flow document", () => {
    expect(
      flowDocumentSchema.safeParse({
        data: { nodes: [{ id: "a", type: "regular", title: "A", data: {} }], edges: [] },
      }).success,
    ).toBe(true);
  });

  describe("config.waveSize", () => {
    const withWaveSize = (waveSize: unknown) =>
      flowDocumentSchema.safeParse({
        data: { nodes: [{ id: "a", type: "regular", title: "A" }], edges: [] },
        config: { waveSize },
      }).success;

    it("accepts a size inside the supported range", () => {
      expect(withWaveSize(1.5)).toBe(true);
    });

    it("accepts a finite size outside the range — the editor clamps it", () => {
      expect(withWaveSize(0)).toBe(true);
      expect(withWaveSize(25)).toBe(true);
    });

    it.each(["2", null, Number.NaN, Number.POSITIVE_INFINITY, true])("rejects %s", (waveSize) => {
      expect(withWaveSize(waveSize)).toBe(false);
    });
  });

  it("rejects data missing the required edges array", () => {
    expect(flowDocumentSchema.safeParse({ data: { nodes: [] } }).success).toBe(false);
  });

  it("rejects a non-string title", () => {
    expect(
      flowDocumentSchema.safeParse({
        data: { nodes: [{ id: "a", type: "regular", title: 123, data: {} }], edges: [] },
      }).success,
    ).toBe(false);
  });

  it("rejects a non-string status", () => {
    expect(
      flowDocumentSchema.safeParse({
        data: {
          nodes: [{ id: "a", type: "regular", title: "A", status: 1, data: {} }],
          edges: [],
        },
      }).success,
    ).toBe(false);
  });

  it("rejects a non-string subTitle and description", () => {
    expect(
      flowDocumentSchema.safeParse({
        data: {
          nodes: [{ id: "a", type: "regular", title: "A", subTitle: 1, data: {} }],
          edges: [],
        },
      }).success,
    ).toBe(false);
    expect(
      flowDocumentSchema.safeParse({
        data: {
          nodes: [{ id: "a", type: "regular", title: "A", description: 1, data: {} }],
          edges: [],
        },
      }).success,
    ).toBe(false);
  });

  it("rejects a malformed node (missing title)", () => {
    expect(
      flowDocumentSchema.safeParse({
        data: {
          nodes: [{ id: "b", type: "regular" /* missing title */, data: {} }],
          edges: [],
        },
      }).success,
    ).toBe(false);
  });

  it("rejects non-number viewport coordinates", () => {
    expect(
      flowDocumentSchema.safeParse({
        data: {
          nodes: [],
          edges: [],
          viewport: { x: "0", y: 0, zoom: 1 },
        },
      }).success,
    ).toBe(false);
  });

  it("accepts a node with a contextDisplay declaration", () => {
    expect(
      flowDocumentSchema.safeParse({
        data: {
          nodes: [
            {
              id: "a",
              type: "regular",
              title: "A",
              contextDisplay: {
                columns: [{ key: "amount", label: "Amount", pick: "first" }, { key: "iban" }],
              },
            },
          ],
          edges: [],
        },
      }).success,
    ).toBe(true);
  });

  it("rejects a contextDisplay column with an empty key or unknown pick", () => {
    const doc = (column: unknown) => ({
      data: {
        nodes: [{ id: "a", type: "regular", title: "A", contextDisplay: { columns: [column] } }],
        edges: [],
      },
    });

    expect(flowDocumentSchema.safeParse(doc({ key: "" })).success).toBe(false);
    expect(flowDocumentSchema.safeParse(doc({ key: "amount", pick: "last" })).success).toBe(false);
  });

  it("accepts revision and an execution passenger; rejects a non-string revision", () => {
    const data = { nodes: [], edges: [] };

    expect(
      flowDocumentSchema.safeParse({
        data,
        revision: "run-42@17",
        execution: { revision: "run-42@17", nodes: {} },
      }).success,
    ).toBe(true);
    expect(flowDocumentSchema.safeParse({ data, revision: 42 }).success).toBe(false);
  });

  it("rejects an execution passenger that is not a valid ExecutionState", () => {
    expect(
      flowDocumentSchema.safeParse({
        data: { nodes: [], edges: [] },
        execution: { nodes: {} }, // missing required revision
      }).success,
    ).toBe(false);
  });
});
