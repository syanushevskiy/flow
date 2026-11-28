import { describe, expect, it } from "vitest";
import { NODE_HEIGHT } from "com.db.tws.xsight.flow.core";
import {
  buildProgressWaveInput,
  type ProgressWaveInputArgs,
  type WaveInputEdge,
  type WaveInputNode,
} from "../progress-wave-input";

const input = (overrides: Partial<ProgressWaveInputArgs> = {}) =>
  buildProgressWaveInput({
    nodes: [],
    edges: [],
    execution: {},
    traversedEdgeIds: null,
    direction: "horizontal",
    globalRingType: null,
    ...overrides,
  });

const node = (id: string, type: string, extra: Partial<WaveInputNode> = {}): WaveInputNode => ({
  id,
  type,
  ...extra,
});

/** A straight ELK route `length` px long. */
const routed = (id: string, source: string, target: string, length: number): WaveInputEdge => ({
  id,
  source,
  target,
  data: {
    routing: {
      mode: "ORTHOGONAL",
      sections: [{ startPoint: { x: 0, y: 0 }, endPoint: { x: length, y: 0 } }],
    },
  },
});

/** The length the wave is told a node has. */
const nodeLength = (args: Partial<ProgressWaveInputArgs>, id = "n") =>
  input(args).lengths.node!(id);
/** The length the wave is told an edge has. */
const edgeLength = (args: Partial<ProgressWaveInputArgs>, id = "e1") =>
  input(args).lengths.edge!(id);

describe("buildProgressWaveInput", () => {
  describe("which ring each node shows", () => {
    it("passes on the ring each status node shows — nothing else about the node", () => {
      const { nodes } = input({
        nodes: [node("ok", "success"), node("run", "running-inset"), node("bad", "failed")],
      });
      expect(nodes).toEqual([
        { id: "ok", ring: "success" },
        { id: "run", ring: "running" },
        { id: "bad", ring: "failed" },
      ]);
    });

    it("gives a node without a status type no ring, whatever its `status` says", () => {
      const { nodes } = input({ nodes: [node("plain", "regular", { status: "running" })] });
      expect(nodes).toEqual([{ id: "plain", ring: undefined }]);
    });

    it("takes a subflow node's ring from its status", () => {
      const { nodes } = input({ nodes: [node("sub", "subflow", { status: "running" })] });
      expect(nodes[0].ring).toBe("running");
    });

    it("gives a regular node the ring the execution overlay marks it with", () => {
      const { nodes } = input({
        nodes: [node("focused", "regular"), node("counted", "regular"), node("idle", "regular")],
        execution: {
          focused: { status: "running" },
          counted: {
            counts: [
              { status: "success", count: 3 },
              { status: "running", count: 1 },
            ],
          },
        },
      });
      expect(nodes.map((n) => n.ring)).toEqual(["running", "running", undefined]);
    });
  });

  describe("which edges the wave may use", () => {
    const edges: WaveInputEdge[] = [
      { id: "e1", source: "a", target: "b", data: { label: "kept out" } },
      { id: "e2", source: "b", target: "c" },
    ];

    it("keeps every edge when no context is focused, reduced to its endpoints", () => {
      expect(input({ edges }).edges).toEqual([
        { id: "e1", source: "a", target: "b" },
        { id: "e2", source: "b", target: "c" },
      ]);
    });

    it("keeps only the edges a focused context traversed", () => {
      expect(input({ edges, traversedEdgeIds: ["e2"] }).edges).toEqual([
        { id: "e2", source: "b", target: "c" },
      ]);
    });
  });

  describe("how far the wave travels on a node", () => {
    it("measures a ring from the node's rendered height", () => {
      const short = nodeLength({ nodes: [node("n", "success", { measured: { height: 100 } })] })!;
      const tall = nodeLength({ nodes: [node("n", "success", { measured: { height: 200 } })] })!;
      expect(short.lap).toBeGreaterThan(short.transit);
      // 100 px taller → two sides, 100 px each, longer to lap.
      expect(tall.lap).toBeCloseTo(short.lap! + 200, 6);
    });

    it("falls back to the layout height before the node has been measured", () => {
      const unmeasured = nodeLength({ nodes: [node("n", "success")] });
      const measured = nodeLength({
        nodes: [node("n", "success", { measured: { height: NODE_HEIGHT } })],
      });
      expect(unmeasured).toEqual(measured);
    });

    it("measures an outer ring longer than an inset one", () => {
      const nodes = [node("n", "success", { measured: { height: 100 } })];
      const inset = nodeLength({ nodes, globalRingType: "inset" })!;
      const outer = nodeLength({ nodes, globalRingType: "outer" })!;
      expect(outer.lap).toBeGreaterThan(inset.lap!);
      expect(outer.transit).toBeGreaterThan(inset.transit);
    });

    it("always measures a ring from the execution overlay as inset", () => {
      const authored = [node("n", "success", { measured: { height: 100 } })];
      const live = [node("n", "regular", { measured: { height: 100 } })];
      const inset = nodeLength({ nodes: authored, globalRingType: "inset" });
      const overlay = nodeLength({
        nodes: live,
        execution: { n: { status: "success" } },
        globalRingType: "outer",
      });
      expect(overlay).toEqual(inset);
    });

    it("crosses a ring in exactly half a lap in a vertical layout", () => {
      const nodes = [node("n", "success", { measured: { height: 100 } })];
      const vertical = nodeLength({ nodes, direction: "vertical" })!;
      expect(vertical.transit).toBeCloseTo(vertical.lap! / 2, 6);
    });

    it("lets the wave pass straight through a node without a ring", () => {
      const nodes = [node("n", "regular", { measured: { height: 95 } })];
      // Across its 240 px width horizontally, down its height vertically.
      expect(nodeLength({ nodes })).toEqual({ transit: 240 });
      expect(nodeLength({ nodes, direction: "vertical" })).toEqual({ transit: 95 });
    });

    it("has no length for a node it does not know", () => {
      expect(nodeLength({ nodes: [node("n", "success")] }, "ghost")).toBeUndefined();
    });
  });

  describe("how far the wave travels on an edge", () => {
    it("measures an edge along its ELK routing", () => {
      expect(edgeLength({ edges: [routed("e1", "a", "b", 180)] })).toBeCloseTo(180, 6);
    });

    it("leaves an edge that has not been routed yet unmeasured", () => {
      const edges = [
        { id: "fresh", source: "a", target: "b" },
        { id: "labelled", source: "a", target: "b", data: { label: "x" } },
      ];
      expect(edgeLength({ edges }, "fresh")).toBeUndefined();
      expect(edgeLength({ edges }, "labelled")).toBeUndefined();
    });

    it("has no length for an edge it does not know", () => {
      expect(edgeLength({ edges: [routed("e1", "a", "b", 180)] }, "ghost")).toBeUndefined();
    });

    describe("leaving a node taller than the layout assumed", () => {
      // The layout routed the edge from 80 px below the top of `a`, but `a`
      // is really 110 px tall: in a vertical layout its body covers the
      // first 30 px of the edge, and the wave is drawn only on the rest.
      const nodes = [node("a", "regular", { measured: { height: NODE_HEIGHT + 30 } })];
      const edges = [routed("e1", "a", "b", 180)];

      it("counts only the visible stretch in a vertical layout", () => {
        expect(edgeLength({ nodes, edges, direction: "vertical" })).toBeCloseTo(150, 6);
      });

      it("counts the whole route in a horizontal layout, where nothing is covered", () => {
        expect(edgeLength({ nodes, edges, direction: "horizontal" })).toBeCloseTo(180, 6);
      });

      it("counts the whole route from a node of the default height or shorter", () => {
        const short = [node("a", "regular", { measured: { height: NODE_HEIGHT - 10 } })];
        expect(edgeLength({ nodes: short, edges, direction: "vertical" })).toBeCloseTo(180, 6);
      });

      it("counts the whole route when the source node is not in the flow", () => {
        expect(edgeLength({ edges, direction: "vertical" })).toBeCloseTo(180, 6);
      });

      it("never hides more than a third of the edge — the most the wave itself clips", () => {
        // A very tall node on a short edge: 400 px "hidden" out of 180.
        const tower = [node("a", "regular", { measured: { height: NODE_HEIGHT + 400 } })];
        expect(edgeLength({ nodes: tower, edges, direction: "vertical" })).toBeCloseTo(120, 6);
      });
    });
  });

  it("measures nothing until it is asked", () => {
    // A getter that throws stands in for "this was read": building the
    // input must not touch any node's measurement or any edge's routing.
    const untouchable = {
      id: "n",
      type: "success",
      get measured(): never {
        throw new Error("measured was read");
      },
    };
    const unrouted = {
      id: "e1",
      source: "n",
      target: "m",
      get data(): never {
        throw new Error("routing was read");
      },
    };
    expect(() => input({ nodes: [untouchable], edges: [unrouted] })).not.toThrow();
  });

  it("does not depend on where the nodes are", () => {
    // Positions change on every drag tick; the wave must not be re-timed by them.
    const at = (x: number) =>
      input({
        nodes: [
          { ...node("a", "success", { measured: { height: 100 } }), position: { x, y: x } },
          { ...node("b", "running"), position: { x: x * 2, y: 0 } },
        ] as WaveInputNode[],
        edges: [routed("e1", "a", "b", 120)],
      });
    const here = at(0);
    const there = at(500);
    expect(there.nodes).toEqual(here.nodes);
    expect(there.edges).toEqual(here.edges);
    expect(there.lengths.node!("a")).toEqual(here.lengths.node!("a"));
    expect(there.lengths.node!("b")).toEqual(here.lengths.node!("b"));
    expect(there.lengths.edge!("e1")).toEqual(here.lengths.edge!("e1"));
  });
});
