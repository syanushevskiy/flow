import { describe, expect, it } from "vitest";
import { flowDocumentSchema } from "../flow-document.schema";

/**
 * Negative-case suite for the canonical schema. The cross-example
 * positive sweep ("every shipped example is a valid FlowDocument")
 * lives in `flow-data-examples` so this package keeps zero workspace
 * deps beyond `core`.
 */
describe("flowDocumentSchema (negative cases)", () => {
  it("accepts a minimal hierarchy document", () => {
    expect(
      flowDocumentSchema.safeParse({
        data: { kind: "hierarchy", nodes: [{ id: "a", type: "regular", title: "A", data: {} }] },
      }).success,
    ).toBe(true);
  });

  it("accepts a minimal layout document", () => {
    expect(
      flowDocumentSchema.safeParse({
        data: {
          kind: "layout",
          nodes: [
            {
              id: "a",
              type: "regular",
              title: "A",
              position: { x: 0, y: 0 },
              data: {},
            },
          ],
        },
      }).success,
    ).toBe(true);
  });

  it("rejects a non-string title", () => {
    expect(
      flowDocumentSchema.safeParse({
        data: { kind: "hierarchy", nodes: [{ id: "a", type: "regular", title: 123, data: {} }] },
      }).success,
    ).toBe(false);
  });

  it("rejects a non-string status", () => {
    expect(
      flowDocumentSchema.safeParse({
        data: {
          kind: "hierarchy",
          nodes: [{ id: "a", type: "regular", title: "A", status: 1, data: {} }],
        },
      }).success,
    ).toBe(false);
  });

  it("rejects a non-string subTitle and description", () => {
    expect(
      flowDocumentSchema.safeParse({
        data: {
          kind: "hierarchy",
          nodes: [{ id: "a", type: "regular", title: "A", subTitle: 1, data: {} }],
        },
      }).success,
    ).toBe(false);
    expect(
      flowDocumentSchema.safeParse({
        data: {
          kind: "hierarchy",
          nodes: [{ id: "a", type: "regular", title: "A", description: 1, data: {} }],
        },
      }).success,
    ).toBe(false);
  });

  it("rejects an unknown kind", () => {
    expect(flowDocumentSchema.safeParse({ data: { kind: "bogus", nodes: [] } }).success).toBe(
      false,
    );
  });

  it("rejects a non-record data field", () => {
    expect(
      flowDocumentSchema.safeParse({
        data: { kind: "hierarchy", nodes: [{ id: "a", type: "regular", title: "A", data: 5 }] },
      }).success,
    ).toBe(false);
  });

  it("rejects malformed nested children", () => {
    expect(
      flowDocumentSchema.safeParse({
        data: {
          kind: "hierarchy",
          nodes: [
            {
              id: "a",
              type: "regular",
              title: "A",
              data: {},
              children: [{ id: "b", type: "regular" /* missing title */, data: {} }],
            },
          ],
        },
      }).success,
    ).toBe(false);
  });

  it("rejects non-number viewport coordinates", () => {
    expect(
      flowDocumentSchema.safeParse({
        data: {
          kind: "hierarchy",
          nodes: [],
          viewport: { x: "0", y: 0, zoom: 1 },
        },
      }).success,
    ).toBe(false);
  });
});
