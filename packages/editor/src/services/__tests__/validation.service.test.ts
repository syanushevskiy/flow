import { describe, expect, it } from "vitest";
import { flowMessageSchema } from "../validation.service";

describe("flowMessageSchema", () => {
  it("accepts a minimal layout FlowMessage", () => {
    const result = flowMessageSchema.safeParse({
      type: "FLOW_DATA",
      payload: {
        data: {
          kind: "layout",
          nodes: [],
        },
      },
    });
    expect(result.success).toBe(true);
  });

  it("accepts a hierarchy FlowMessage with nested children", () => {
    const result = flowMessageSchema.safeParse({
      type: "FLOW_DATA",
      payload: {
        data: {
          kind: "hierarchy",
          nodes: [
            {
              id: "root",
              type: "regular",
              label: "Root",
              data: {},
              children: [{ id: "child", type: "regular", label: "Child", data: {} }],
            },
          ],
          mode: "edit",
        },
      },
    });
    expect(result.success).toBe(true);
  });

  it("accepts config.ringType=inset", () => {
    const result = flowMessageSchema.safeParse({
      type: "FLOW_DATA",
      payload: {
        data: { kind: "layout", nodes: [] },
        config: { ringType: "inset", darkMode: true, readOnly: false },
      },
    });
    expect(result.success).toBe(true);
  });

  it("rejects the wrong message type", () => {
    const result = flowMessageSchema.safeParse({
      type: "SOMETHING_ELSE",
      payload: { data: { kind: "layout", nodes: [] } },
    });
    expect(result.success).toBe(false);
  });

  it("rejects an unknown data.kind", () => {
    const result = flowMessageSchema.safeParse({
      type: "FLOW_DATA",
      payload: { data: { kind: "bogus", nodes: [] } },
    });
    expect(result.success).toBe(false);
  });

  it("rejects an invalid mode value", () => {
    const result = flowMessageSchema.safeParse({
      type: "FLOW_DATA",
      payload: { data: { kind: "layout", nodes: [], mode: "nope" } },
    });
    expect(result.success).toBe(false);
  });

  it("rejects an invalid ringType", () => {
    const result = flowMessageSchema.safeParse({
      type: "FLOW_DATA",
      payload: {
        data: { kind: "layout", nodes: [] },
        config: { ringType: "bogus-ring" },
      },
    });
    expect(result.success).toBe(false);
  });
});
