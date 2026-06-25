import { describe, expect, it } from "vitest";
import type { FlowNodeBase } from "com.db.tws.xsight.flow.api";
import { toNodeRenderData } from "../node-render-data";

const base = (over: Partial<FlowNodeBase> = {}): FlowNodeBase => ({
  id: "n",
  type: "regular",
  title: "Title",
  ...over,
});

describe("toNodeRenderData", () => {
  it("projects top-level display fields + form", () => {
    const form = { schema: { type: "object", properties: {} } };
    const rd = toNodeRenderData(
      base({
        subTitle: "sub",
        description: "desc",
        actions: [{ actionId: "a", label: "A" }],
        form,
      }),
    );
    expect(rd).toMatchObject({
      title: "Title",
      subTitle: "sub",
      description: "desc",
      type: "regular",
      form,
    });
    expect(rd.actions).toEqual([{ actionId: "a", label: "A" }]);
  });

  it("carries raw status but filters raw RingStatus enums out of statusLabel", () => {
    expect(toNodeRenderData(base({ status: "completed" }))).toMatchObject({
      status: "completed",
      statusLabel: "completed",
    });
  });

  it.each(["success", "running", "failed"])(
    "filters raw RingStatus %s out of statusLabel but keeps it as status",
    (s) => {
      expect(toNodeRenderData(base({ status: s }))).toMatchObject({
        status: s,
        statusLabel: undefined,
      });
    },
  );

  it("leaves status and statusLabel undefined when node.status is absent", () => {
    const rd = toNodeRenderData(base());
    expect(rd.status).toBeUndefined();
    expect(rd.statusLabel).toBeUndefined();
  });

  it("takes subflowId from the top-level field, never from data", () => {
    const rd = toNodeRenderData(base({ subflowId: "sub-1", data: { subflowId: "WRONG" } }));
    expect(rd.subflowId).toBe("sub-1");
  });

  it("omits subflowId when absent or an empty string", () => {
    expect(toNodeRenderData(base())).not.toHaveProperty("subflowId");
    expect(toNodeRenderData(base({ subflowId: "" }))).not.toHaveProperty("subflowId");
  });

  it("never sources display fields from data", () => {
    const rd = toNodeRenderData(base({ title: "Top", data: { title: "FromData", status: "x" } }));
    expect(rd.title).toBe("Top");
    expect(rd.status).toBeUndefined();
    expect(rd).not.toHaveProperty("secret");
  });
});
