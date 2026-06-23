import { describe, expect, it } from "vitest";
import { flowMessageSchema } from "../validation.service";

describe("flowMessageSchema", () => {
  it("accepts a minimal FlowMessage", () => {
    const result = flowMessageSchema.safeParse({
      type: "FLOW_DATA",
      payload: {
        data: {
          nodes: [],
          edges: [],
        },
      },
    });
    expect(result.success).toBe(true);
  });

  it("accepts a FlowMessage with flat nodes + explicit edges", () => {
    const result = flowMessageSchema.safeParse({
      type: "FLOW_DATA",
      payload: {
        data: {
          nodes: [
            { id: "root", type: "regular", title: "Root", data: {} },
            { id: "child", type: "regular", title: "Child", data: {} },
          ],
          edges: [{ id: "root->child", source: "root", target: "child" }],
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
        data: { nodes: [], edges: [] },
        config: { ringType: "inset", darkMode: true, readOnly: false },
      },
    });
    expect(result.success).toBe(true);
  });

  it("rejects the wrong message type", () => {
    const result = flowMessageSchema.safeParse({
      type: "SOMETHING_ELSE",
      payload: { data: { nodes: [], edges: [] } },
    });
    expect(result.success).toBe(false);
  });

  it("rejects data missing the required edges array", () => {
    const result = flowMessageSchema.safeParse({
      type: "FLOW_DATA",
      payload: { data: { nodes: [] } },
    });
    expect(result.success).toBe(false);
  });

  it("rejects an invalid mode value", () => {
    const result = flowMessageSchema.safeParse({
      type: "FLOW_DATA",
      payload: { data: { nodes: [], edges: [], mode: "nope" } },
    });
    expect(result.success).toBe(false);
  });

  it("rejects an invalid ringType", () => {
    const result = flowMessageSchema.safeParse({
      type: "FLOW_DATA",
      payload: {
        data: { nodes: [], edges: [] },
        config: { ringType: "bogus-ring" },
      },
    });
    expect(result.success).toBe(false);
  });
});
