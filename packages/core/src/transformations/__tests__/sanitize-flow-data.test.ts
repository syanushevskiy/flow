import { beforeEach, afterEach, describe, expect, it, vi } from "vitest";
import type { FlowData } from "com.db.tws.xsight.flow.api";
import { sanitizeFlowData, FALLBACK_NODE_TYPE } from "../sanitize-flow-data";

const KNOWN = ["regular", "initiation", "subflow"];

const node = (id: string, type: string) => ({ id, type, title: id });
const edge = (id: string, source: string, target: string) => ({ id, source, target });

let warnSpy: ReturnType<typeof vi.spyOn>;
beforeEach(() => {
  warnSpy = vi.spyOn(console, "warn").mockImplementation(() => {});
});
afterEach(() => warnSpy.mockRestore());

describe("sanitizeFlowData", () => {
  describe("node types", () => {
    it("keeps known types untouched", () => {
      const data: FlowData = { nodes: [node("a", "initiation"), node("b", "subflow")], edges: [] };
      expect(sanitizeFlowData(data, KNOWN).nodes.map((n) => n.type)).toEqual([
        "initiation",
        "subflow",
      ]);
    });

    it("resets empty and unknown types to regular", () => {
      const data: FlowData = {
        nodes: [node("a", ""), node("b", "jdbc-pump"), node("c", "regular")],
        edges: [],
      };
      expect(sanitizeFlowData(data, KNOWN).nodes.map((n) => n.type)).toEqual([
        FALLBACK_NODE_TYPE,
        FALLBACK_NODE_TYPE,
        "regular",
      ]);
    });

    it("treats a missing (non-string) type as unknown", () => {
      const data = { nodes: [{ id: "a", title: "A" }], edges: [] } as unknown as FlowData;
      expect(sanitizeFlowData(data, KNOWN).nodes[0].type).toBe(FALLBACK_NODE_TYPE);
    });
  });

  describe("edges", () => {
    it("removes edges missing a source or target, keeps valid ones", () => {
      const data: FlowData = {
        nodes: [node("a", "regular"), node("b", "regular")],
        edges: [
          edge("ok", "a", "b"),
          edge("noSrc", "", "b"),
          edge("noTgt", "a", ""),
          edge("noBoth", "", ""),
        ],
      };
      expect(sanitizeFlowData(data, KNOWN).edges.map((e) => e.id)).toEqual(["ok"]);
    });

    it("keeps edges that reference a missing node (that is pruneDanglingEdges' job, not this)", () => {
      const data: FlowData = {
        nodes: [node("a", "regular")],
        edges: [edge("dangling", "a", "ghost")],
      };
      expect(sanitizeFlowData(data, KNOWN).edges.map((e) => e.id)).toEqual(["dangling"]);
    });
  });

  describe("console.warn summary", () => {
    it("warns once, summarising retyped nodes and dropped edges with reasons", () => {
      const data: FlowData = {
        nodes: [node("n1", ""), node("n2", "weird")],
        edges: [edge("e1", "", "n1"), edge("e2", "n1", "")],
      };
      sanitizeFlowData(data, KNOWN);
      expect(warnSpy).toHaveBeenCalledTimes(1);
      const msg = warnSpy.mock.calls[0][0] as string;
      expect(msg).toContain("2 node(s)");
      expect(msg).toContain('"n1" (was empty)');
      expect(msg).toContain('"n2" (was "weird")');
      expect(msg).toContain("2 edge(s)");
      expect(msg).toContain('"e1" (missing source)');
      expect(msg).toContain('"e2" (missing target)');
    });

    it("reports both endpoints when an edge is missing source and target", () => {
      sanitizeFlowData({ nodes: [], edges: [edge("e", "", "")] }, KNOWN);
      expect(warnSpy.mock.calls[0][0]).toContain("missing source and target");
    });

    it("does not warn when nothing needs cleaning", () => {
      sanitizeFlowData({ nodes: [node("a", "regular")], edges: [edge("e", "a", "a")] }, KNOWN);
      expect(warnSpy).not.toHaveBeenCalled();
    });
  });

  it("returns a new object and never mutates the input", () => {
    const data: FlowData = {
      nodes: [node("a", "bad")],
      edges: [edge("e", "", "a")],
      viewport: { x: 1, y: 2, zoom: 3 },
      mode: "edit",
    };
    const out = sanitizeFlowData(data, KNOWN);
    expect(out).not.toBe(data);
    expect(out.viewport).toEqual({ x: 1, y: 2, zoom: 3 });
    expect(out.mode).toBe("edit");
    // input unchanged
    expect(data.nodes[0].type).toBe("bad");
    expect(data.edges).toHaveLength(1);
  });

  it("accepts a Set as well as an array of known types", () => {
    const data: FlowData = { nodes: [node("a", "subflow")], edges: [] };
    expect(sanitizeFlowData(data, new Set(KNOWN)).nodes[0].type).toBe("subflow");
  });
});
