import { describe, expect, it, vi } from "vitest";

const lastLayoutOptions: { current: Record<string, string> } = { current: {} };

vi.mock("elkjs/lib/elk.bundled.js", () => ({
  default: class ElkStub {
    async layout(graph: { layoutOptions: Record<string, string>; children: { id: string }[] }) {
      lastLayoutOptions.current = graph.layoutOptions;
      const direction = graph.layoutOptions["elk.direction"];
      const yBase = direction === "DOWN" ? 50 : 0;
      return {
        children: graph.children.map((c, i) => ({
          id: c.id,
          x: i * 100,
          y: yBase,
        })),
      };
    }
  },
}));

import { applyElkLayout, MIN_NODE_SPACING } from "../elk-layout";
import type { FixedLayoutNode, FlowEdge } from "com.db.tws.xsight.flow.api";

const sampleNodes: FixedLayoutNode[] = [
  { id: "a", type: "regular", title: "A", position: { x: 999, y: 999 }, data: {} },
  { id: "b", type: "regular", title: "B", position: { x: 999, y: 999 }, data: {} },
];

const sampleEdges: FlowEdge[] = [{ id: "a->b", source: "a", target: "b" }];

describe("applyElkLayout", () => {
  it("assigns positions from elk output, horizontal default", async () => {
    const out = await applyElkLayout(sampleNodes, sampleEdges);
    expect(out[0].position).toEqual({ x: 0, y: 0 });
    expect(out[1].position).toEqual({ x: 100, y: 0 });
  });

  it("forwards vertical direction to elk", async () => {
    const out = await applyElkLayout(sampleNodes, sampleEdges, "vertical");
    expect(out[0].position.y).toBe(50);
    expect(out[1].position.y).toBe(50);
  });

  it("preserves nodes not returned by elk", async () => {
    const out = await applyElkLayout(sampleNodes, sampleEdges, "horizontal");
    expect(out).toHaveLength(2);
    expect(out[0].id).toBe("a");
    expect(out[1].id).toBe("b");
  });

  it("does not mutate input nodes", async () => {
    const before = JSON.stringify(sampleNodes);
    await applyElkLayout(sampleNodes, sampleEdges);
    expect(JSON.stringify(sampleNodes)).toBe(before);
  });

  it("handles empty input", async () => {
    const out = await applyElkLayout([], []);
    expect(out).toEqual([]);
  });

  it("defaults nodeSpacing to MIN_NODE_SPACING and doubles for between-layers", async () => {
    await applyElkLayout(sampleNodes, sampleEdges);
    expect(lastLayoutOptions.current["elk.spacing.nodeNode"]).toBe(String(MIN_NODE_SPACING));
    expect(lastLayoutOptions.current["elk.layered.spacing.nodeNodeBetweenLayers"]).toBe(
      String(MIN_NODE_SPACING * 2),
    );
  });

  it("forwards custom nodeSpacing", async () => {
    await applyElkLayout(sampleNodes, sampleEdges, "horizontal", { nodeSpacing: 160 });
    expect(lastLayoutOptions.current["elk.spacing.nodeNode"]).toBe("160");
    expect(lastLayoutOptions.current["elk.layered.spacing.nodeNodeBetweenLayers"]).toBe("320");
  });

  it("clamps nodeSpacing below MIN_NODE_SPACING up to the minimum", async () => {
    await applyElkLayout(sampleNodes, sampleEdges, "horizontal", { nodeSpacing: 10 });
    expect(lastLayoutOptions.current["elk.spacing.nodeNode"]).toBe(String(MIN_NODE_SPACING));
  });

  it("MIN_NODE_SPACING is at least 80 (twice the historical default of 40)", () => {
    expect(MIN_NODE_SPACING).toBeGreaterThanOrEqual(80);
  });
});
