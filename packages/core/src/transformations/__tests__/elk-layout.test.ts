import { describe, expect, it, vi } from "vitest";

const lastLayoutOptions: { current: Record<string, string> } = { current: {} };
const lastChildren: { current: { id: string; width: number; height: number }[] } = { current: [] };
const lastEdges: { current: { id: string; sources: string[]; targets: string[] }[] } = {
  current: [],
};

interface StubChild {
  id: string;
  width: number;
  height: number;
  ports?: { id: string; x: number; y: number; layoutOptions?: Record<string, string> }[];
  layoutOptions?: Record<string, string>;
}
const lastChildrenTyped: { current: StubChild[] } = { current: [] };

vi.mock("elkjs/lib/elk.bundled.js", () => ({
  default: class ElkStub {
    async layout(graph: {
      layoutOptions: Record<string, string>;
      children: StubChild[];
      edges: { id: string; sources: string[]; targets: string[] }[];
    }) {
      lastLayoutOptions.current = graph.layoutOptions;
      lastChildren.current = graph.children;
      lastChildrenTyped.current = graph.children;
      lastEdges.current = graph.edges;
      const direction = graph.layoutOptions["elk.direction"];
      const yBase = direction === "DOWN" ? 50 : 0;
      return {
        children: graph.children.map((c, i) => ({
          id: c.id,
          x: i * 100,
          y: yBase,
        })),
        edges: graph.edges.map((e) => ({
          id: e.id,
          sections: [
            {
              startPoint: { x: 0, y: 0 },
              endPoint: { x: 100, y: 0 },
              bendPoints: [{ x: 50, y: 20 }],
            },
          ],
        })),
      };
    }
  },
}));

import {
  applyElkLayout,
  DEFAULT_EDGE_ROUTING,
  DEFAULT_NODE_SPACING,
  MIN_NODE_SPACING,
} from "../elk-layout";
import type { FixedLayoutNode, FlowEdge } from "com.db.tws.xsight.flow.api";

const sampleNodes: FixedLayoutNode[] = [
  { id: "a", type: "regular", title: "A", position: { x: 999, y: 999 }, data: {} },
  { id: "b", type: "regular", title: "B", position: { x: 999, y: 999 }, data: {} },
];

const sampleEdges: FlowEdge[] = [{ id: "a->b", source: "a", target: "b" }];

describe("applyElkLayout", () => {
  it("assigns positions from elk output, horizontal default", async () => {
    const { nodes } = await applyElkLayout(sampleNodes, sampleEdges);
    expect(nodes[0].position).toEqual({ x: 0, y: 0 });
    expect(nodes[1].position).toEqual({ x: 100, y: 0 });
  });

  it("forwards vertical direction to elk", async () => {
    const { nodes } = await applyElkLayout(sampleNodes, sampleEdges, "vertical");
    expect(nodes[0].position.y).toBe(50);
    expect(nodes[1].position.y).toBe(50);
  });

  it("preserves nodes not returned by elk", async () => {
    const { nodes } = await applyElkLayout(sampleNodes, sampleEdges, "horizontal");
    expect(nodes).toHaveLength(2);
    expect(nodes[0].id).toBe("a");
    expect(nodes[1].id).toBe("b");
  });

  it("does not mutate input nodes", async () => {
    const before = JSON.stringify(sampleNodes);
    await applyElkLayout(sampleNodes, sampleEdges);
    expect(JSON.stringify(sampleNodes)).toBe(before);
  });

  it("handles empty input", async () => {
    const { nodes, edgeRoutings } = await applyElkLayout([], []);
    expect(nodes).toEqual([]);
    expect(edgeRoutings.size).toBe(0);
  });

  it("defaults nodeSpacing to DEFAULT_NODE_SPACING and doubles for between-layers", async () => {
    await applyElkLayout(sampleNodes, sampleEdges);
    expect(lastLayoutOptions.current["elk.spacing.nodeNode"]).toBe(String(DEFAULT_NODE_SPACING));
    expect(lastLayoutOptions.current["elk.layered.spacing.nodeNodeBetweenLayers"]).toBe(
      String(DEFAULT_NODE_SPACING * 2),
    );
  });

  it("forwards custom nodeSpacing", async () => {
    await applyElkLayout(sampleNodes, sampleEdges, "horizontal", { nodeSpacing: 160 });
    expect(lastLayoutOptions.current["elk.spacing.nodeNode"]).toBe("160");
    expect(lastLayoutOptions.current["elk.layered.spacing.nodeNodeBetweenLayers"]).toBe("320");
  });

  it("clamps nodeSpacing below MIN_NODE_SPACING up to the minimum", async () => {
    await applyElkLayout(sampleNodes, sampleEdges, "horizontal", { nodeSpacing: 5 });
    expect(lastLayoutOptions.current["elk.spacing.nodeNode"]).toBe(String(MIN_NODE_SPACING));
  });

  it("honours a tight 20px spacing (the slider floor) without clamping it up", async () => {
    await applyElkLayout(sampleNodes, sampleEdges, "horizontal", { nodeSpacing: MIN_NODE_SPACING });
    expect(lastLayoutOptions.current["elk.spacing.nodeNode"]).toBe(String(MIN_NODE_SPACING));
  });

  it("MIN_NODE_SPACING (20) is the floor, below the comfortable DEFAULT_NODE_SPACING (80)", () => {
    expect(MIN_NODE_SPACING).toBe(20);
    expect(DEFAULT_NODE_SPACING).toBe(80);
    expect(MIN_NODE_SPACING).toBeLessThan(DEFAULT_NODE_SPACING);
  });

  describe("nodeHeightOverrides", () => {
    it("inflates ELK child height by the override (without overrides → base NODE_HEIGHT)", async () => {
      await applyElkLayout(sampleNodes, sampleEdges);
      const childA = lastChildren.current.find((c) => c.id === "a");
      const baseHeight = childA?.height;
      expect(baseHeight).toBeGreaterThan(0);

      await applyElkLayout(sampleNodes, sampleEdges, "horizontal", {
        nodeHeightOverrides: new Map([["a", 120]]),
      });
      const inflatedA = lastChildren.current.find((c) => c.id === "a");
      expect(inflatedA?.height).toBe((baseHeight ?? 0) + 120);
    });

    it("only inflates listed nodes; others keep base height", async () => {
      await applyElkLayout(sampleNodes, sampleEdges, "horizontal", {
        nodeHeightOverrides: new Map([["a", 80]]),
      });
      const a = lastChildren.current.find((c) => c.id === "a");
      const b = lastChildren.current.find((c) => c.id === "b");
      expect(a?.height).toBeGreaterThan(b?.height ?? 0);
      expect(b?.height).toBeGreaterThan(0);
    });

    it("empty override map matches default behavior", async () => {
      await applyElkLayout(sampleNodes, sampleEdges, "horizontal", {
        nodeHeightOverrides: new Map(),
      });
      const a = lastChildren.current.find((c) => c.id === "a");
      const b = lastChildren.current.find((c) => c.id === "b");
      expect(a?.height).toBe(b?.height);
    });
  });

  describe("nodeWidthOverrides (axis-aware appendix for vertical layout)", () => {
    it("inflates ELK child width by the override (base + override)", async () => {
      await applyElkLayout(sampleNodes, sampleEdges);
      const baseWidth = lastChildren.current.find((c) => c.id === "a")?.width ?? 0;
      await applyElkLayout(sampleNodes, sampleEdges, "vertical", {
        nodeWidthOverrides: new Map([["a", 120]]),
      });
      const inflated = lastChildren.current.find((c) => c.id === "a");
      expect(inflated?.width).toBe(baseWidth + 120);
    });

    it("width and height overrides compose independently", async () => {
      await applyElkLayout(sampleNodes, sampleEdges, "vertical", {
        nodeWidthOverrides: new Map([["a", 100]]),
        nodeHeightOverrides: new Map([["a", 50]]),
      });
      const baseW = lastChildren.current.find((c) => c.id === "b")?.width ?? 0;
      const baseH = lastChildren.current.find((c) => c.id === "b")?.height ?? 0;
      const a = lastChildren.current.find((c) => c.id === "a");
      expect(a?.width).toBe(baseW + 100);
      expect(a?.height).toBe(baseH + 50);
    });
  });

  describe("explicit ELK ports + body offsets", () => {
    it("emits two ports per node at the handle position (horizontal → WEST + EAST)", async () => {
      await applyElkLayout(sampleNodes, sampleEdges);
      const childA = lastChildrenTyped.current.find((c) => c.id === "a");
      expect(childA?.layoutOptions?.["elk.portConstraints"]).toBe("FIXED_POS");
      expect(childA?.ports).toHaveLength(2);
      const sides = childA?.ports?.map((p) => p.layoutOptions?.["elk.port.side"]).sort();
      expect(sides).toEqual(["EAST", "WEST"]);
      // EAST port at right edge of body, vertically centered on body.
      const east = childA?.ports?.find((p) => p.layoutOptions?.["elk.port.side"] === "EAST");
      expect(east?.x).toBe(240); // NODE_WIDTH
      expect(east?.y).toBe(40); // NODE_HEIGHT / 2
    });

    it("vertical layout swaps to NORTH + SOUTH ports", async () => {
      await applyElkLayout(sampleNodes, sampleEdges, "vertical");
      const childA = lastChildrenTyped.current.find((c) => c.id === "a");
      const sides = childA?.ports?.map((p) => p.layoutOptions?.["elk.port.side"]).sort();
      expect(sides).toEqual(["NORTH", "SOUTH"]);
    });

    it("shifts port position by the body offset and returns shifted positions", async () => {
      const RING = 20;
      const offsets = new Map([["a", { x: RING, y: RING }]]);
      const out = await applyElkLayout(sampleNodes, sampleEdges, "horizontal", {
        nodeWidthOverrides: new Map([["a", RING * 2]]),
        nodeHeightOverrides: new Map([["a", RING * 2]]),
        nodeBodyOffsets: offsets,
      });
      const childA = lastChildrenTyped.current.find((c) => c.id === "a");
      const east = childA?.ports?.find((p) => p.layoutOptions?.["elk.port.side"] === "EAST");
      // EAST port sits on the bbox edge (= ring perimeter for outer-ring nodes):
      //   x = bodyRight + offset.x = (offset.x + NODE_WIDTH) + offset.x = 20 + 240 + 20 = 280
      //   y = offset.y + NODE_HEIGHT/2 = 20 + 40 = 60
      expect(east?.x).toBe(280);
      expect(east?.y).toBe(60);
      // Returned node position is ELK position + body offset (so the body
      // renders centred inside the inflated bbox).
      expect(out.nodes[0].position).toEqual({ x: 0 + RING, y: 0 + RING });
    });

    it("edges reference the port ids on the layout-direction sides", async () => {
      await applyElkLayout(sampleNodes, sampleEdges, "horizontal");
      expect(lastEdges.current[0].sources).toEqual(["a__e"]);
      expect(lastEdges.current[0].targets).toEqual(["b__w"]);
      await applyElkLayout(sampleNodes, sampleEdges, "vertical");
      expect(lastEdges.current[0].sources).toEqual(["a__s"]);
      expect(lastEdges.current[0].targets).toEqual(["b__n"]);
    });

    it("pins port sides for horizontal only (SPLINES dipping fix is direction-specific)", async () => {
      await applyElkLayout(sampleNodes, sampleEdges, "horizontal");
      expect(lastLayoutOptions.current["elk.layered.allowNonFlowPortsToSwitchSides"]).toBe("false");
      await applyElkLayout(sampleNodes, sampleEdges, "vertical");
      expect(lastLayoutOptions.current["elk.layered.allowNonFlowPortsToSwitchSides"]).toBe("true");
    });

    it("uses CONSERVATIVE splines mode so curves stay outside the ring bbox", async () => {
      await applyElkLayout(sampleNodes, sampleEdges);
      expect(lastLayoutOptions.current["elk.layered.edgeRouting.splines.mode"]).toBe(
        "CONSERVATIVE",
      );
    });
  });

  describe("edgeRouting", () => {
    it(`defaults to ${DEFAULT_EDGE_ROUTING}`, async () => {
      await applyElkLayout(sampleNodes, sampleEdges);
      expect(lastLayoutOptions.current["elk.edgeRouting"]).toBe(DEFAULT_EDGE_ROUTING);
    });

    it("forwards ORTHOGONAL / POLYLINE / SPLINES", async () => {
      for (const mode of ["ORTHOGONAL", "POLYLINE", "SPLINES"] as const) {
        await applyElkLayout(sampleNodes, sampleEdges, "horizontal", { edgeRouting: mode });
        expect(lastLayoutOptions.current["elk.edgeRouting"]).toBe(mode);
      }
    });

    it("returns edge routings keyed by edge id with the requested mode", async () => {
      const { edgeRoutings } = await applyElkLayout(sampleNodes, sampleEdges, "horizontal", {
        edgeRouting: "SPLINES",
      });
      const routing = edgeRoutings.get("a->b");
      expect(routing?.mode).toBe("SPLINES");
      expect(routing?.sections[0].startPoint).toEqual({ x: 0, y: 0 });
      expect(routing?.sections[0].endPoint).toEqual({ x: 100, y: 0 });
      expect(routing?.sections[0].bendPoints).toEqual([{ x: 50, y: 20 }]);
    });
  });
});
