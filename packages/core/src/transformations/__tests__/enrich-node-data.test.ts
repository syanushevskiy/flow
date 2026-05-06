import { describe, expect, it } from "vitest";
import { enrichNodeData } from "../enrich-node-data";

const baseNode = {
  id: "n1",
  type: "regular",
  title: "Title",
  data: { existing: "keep" },
};

describe("enrichNodeData", () => {
  it("always mirrors title and preserves existing data keys", () => {
    expect(enrichNodeData(baseNode)).toEqual({ existing: "keep", title: "Title" });
  });

  it("includes subTitle when defined, omits when undefined", () => {
    expect(enrichNodeData({ ...baseNode, subTitle: "Sub" })).toMatchObject({ subTitle: "Sub" });
    expect(enrichNodeData(baseNode)).not.toHaveProperty("subTitle");
  });

  it("includes description when defined, omits when undefined", () => {
    expect(enrichNodeData({ ...baseNode, description: "Desc" })).toMatchObject({
      description: "Desc",
    });
    expect(enrichNodeData(baseNode)).not.toHaveProperty("description");
  });

  it("includes status when defined, omits when undefined", () => {
    expect(enrichNodeData({ ...baseNode, status: "done" })).toMatchObject({ status: "done" });
    expect(enrichNodeData(baseNode)).not.toHaveProperty("status");
  });

  it("includes actions when provided, omits when undefined", () => {
    const actions = [{ actionId: "run", label: "Run" }];
    expect(enrichNodeData({ ...baseNode, actions })).toMatchObject({ actions });
    expect(enrichNodeData(baseNode)).not.toHaveProperty("actions");
  });

  it("does not overwrite top-level fields with stale data of the same key", () => {
    const result = enrichNodeData({ ...baseNode, title: "New", data: { title: "Stale" } });
    expect(result.title).toBe("New");
  });

  it("preserves arbitrary data keys (e.g. ringWaveOffset, action) alongside mirrored fields", () => {
    const result = enrichNodeData({
      ...baseNode,
      subTitle: "Sub",
      data: { ringWaveOffset: 0.5, action: "validate" },
    });
    expect(result).toMatchObject({
      title: "Title",
      subTitle: "Sub",
      ringWaveOffset: 0.5,
      action: "validate",
    });
  });
});
