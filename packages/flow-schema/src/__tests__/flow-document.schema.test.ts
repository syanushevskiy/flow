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

  it("rejects a non-record data field", () => {
    expect(
      flowDocumentSchema.safeParse({
        data: { nodes: [{ id: "a", type: "regular", title: "A", data: 5 }], edges: [] },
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
});
