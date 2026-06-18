import { describe, expect, it } from "vitest";
import { pruneDanglingEdges } from "../prune-dangling-edges";

const nodes = [{ id: "a" }, { id: "b" }];

describe("pruneDanglingEdges", () => {
  it("keeps edges whose source and target both exist", () => {
    const edges = [{ id: "e1", source: "a", target: "b" }];
    const { valid, dropped } = pruneDanglingEdges(nodes, edges);
    expect(valid).toEqual(edges);
    expect(dropped).toEqual([]);
  });

  it("drops an edge whose target references a missing node", () => {
    const edges = [
      { id: "good", source: "a", target: "b" },
      { id: "bad", source: "b", target: "Stop" },
    ];
    const { valid, dropped } = pruneDanglingEdges(nodes, edges);
    expect(valid.map((e) => e.id)).toEqual(["good"]);
    expect(dropped).toEqual([{ edge: edges[1], missing: ["target"] }]);
  });

  it("drops an edge whose source references a missing node", () => {
    const edges = [{ id: "bad", source: "ghost", target: "a" }];
    const { valid, dropped } = pruneDanglingEdges(nodes, edges);
    expect(valid).toEqual([]);
    expect(dropped[0].missing).toEqual(["source"]);
  });

  it("reports both endpoints when neither exists", () => {
    const edges = [{ id: "bad", source: "x", target: "y" }];
    const { dropped } = pruneDanglingEdges(nodes, edges);
    expect(dropped[0].missing).toEqual(["source", "target"]);
  });

  it("returns empty partitions for no edges", () => {
    expect(pruneDanglingEdges(nodes, [])).toEqual({ valid: [], dropped: [] });
  });
});
