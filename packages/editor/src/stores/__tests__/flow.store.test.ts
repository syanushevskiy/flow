import { beforeEach, describe, expect, it, vi } from "vitest";
import type {
  FlowEdge,
  FixedLayoutNode,
  HierarchyNode,
  Viewport,
  FlowData,
} from "com.db.tws.xsight.flow.api";
import type { NodeChange, EdgeChange } from "@xyflow/react";
import {
  flowState,
  getSelectedNodes,
  setHierarchy,
  setFlowData,
  addNode,
  removeNode,
  updateNodePosition,
  updateNodeData,
  updateNodeField,
  addEdge,
  removeEdge,
  selectNodes,
  clearElementSelection,
  setViewport,
  restoreSnapshot,
  applyNodeChanges,
  applyEdgeChanges,
  resetFlow,
} from "../flow.store";

const makeNode = (id: string, overrides: Partial<FixedLayoutNode> = {}): FixedLayoutNode => ({
  id,
  type: "regular",
  title: id,
  position: { x: 0, y: 0 },
  data: {},
  ...overrides,
});

const makeEdge = (id: string, source: string, target: string): FlowEdge => ({
  id,
  source,
  target,
});

beforeEach(() => {
  resetFlow();
});

describe("flow.store", () => {
  describe("initial state", () => {
    it("starts empty with identity viewport and no selection", () => {
      expect(flowState.nodes).toEqual([]);
      expect(flowState.edges).toEqual([]);
      expect(flowState.viewport).toEqual({ x: 0, y: 0, zoom: 1 });
      expect(flowState.selectedNodeIds).toEqual([]);
    });
  });

  describe("getSelectedNodes", () => {
    it("returns nodes whose ids appear in selectedNodeIds", () => {
      flowState.nodes = [makeNode("a"), makeNode("b"), makeNode("c")];
      flowState.selectedNodeIds = ["a", "c"];

      expect(getSelectedNodes(flowState).map((n) => n.id)).toEqual(["a", "c"]);
    });

    it("returns [] when no ids are selected", () => {
      flowState.nodes = [makeNode("a")];
      expect(getSelectedNodes(flowState)).toEqual([]);
    });

    it("ignores selected ids that do not match any node", () => {
      flowState.nodes = [makeNode("a")];
      flowState.selectedNodeIds = ["ghost"];
      expect(getSelectedNodes(flowState)).toEqual([]);
    });
  });

  describe("setHierarchy", () => {
    it("derives positioned nodes + viewport from a flat hierarchy (edges are explicit, not derived)", () => {
      const hierarchy: HierarchyNode[] = [
        { id: "root", type: "regular", title: "Root", data: {} },
        { id: "child", type: "regular", title: "Child", data: {} },
      ];
      setHierarchy(hierarchy);

      expect(flowState.nodes.map((n) => n.id)).toEqual(["root", "child"]);
      expect(flowState.nodes.every((n) => n.position !== undefined)).toBe(true);
      // No edge derivation — hierarchy edges are declared explicitly.
      expect(flowState.edges).toEqual([]);
    });

    it("replaces prior state", () => {
      flowState.nodes = [makeNode("stale")];
      flowState.edges = [makeEdge("stale", "a", "b")];
      setHierarchy([{ id: "only", type: "regular", title: "Only", data: {} }]);

      expect(flowState.nodes.map((n) => n.id)).toEqual(["only"]);
      expect(flowState.edges).toEqual([]);
    });
  });

  describe("setFlowData", () => {
    it("uses layout nodes as-is when kind=layout", () => {
      const data: FlowData = {
        kind: "layout",
        nodes: [makeNode("a", { position: { x: 10, y: 20 } }), makeNode("b")],
        edges: [makeEdge("e1", "a", "b")],
        viewport: { x: 5, y: 5, zoom: 2 },
      };
      setFlowData(data);

      expect(flowState.nodes[0].id).toBe("a");
      expect(flowState.nodes[0].position).toEqual({ x: 10, y: 20 });
      expect(flowState.edges).toEqual([makeEdge("e1", "a", "b")]);
      expect(flowState.viewport).toEqual({ x: 5, y: 5, zoom: 2 });
    });

    it("drops edges referencing a missing node and warns (both layout and hierarchy)", () => {
      const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
      try {
        // hierarchy kind: valid edge kept, dangling edge (target "Stop") dropped
        setFlowData({
          kind: "hierarchy",
          nodes: [
            { id: "a", type: "regular", title: "A", data: {} },
            { id: "b", type: "regular", title: "B", data: {} },
          ],
          edges: [makeEdge("good", "a", "b"), makeEdge("bad", "b", "Stop")],
        });
        expect(flowState.edges.map((e) => e.id)).toEqual(["good"]);
        expect(warn).toHaveBeenCalledTimes(1);
        expect(warn.mock.calls[0][0]).toContain("bad");
        expect(warn.mock.calls[0][0]).toContain("Stop");

        // layout kind: dangling source is dropped too
        warn.mockClear();
        setFlowData({
          kind: "layout",
          nodes: [makeNode("a")],
          edges: [makeEdge("ghost", "missing", "a")],
        });
        expect(flowState.edges).toEqual([]);
        expect(warn).toHaveBeenCalledTimes(1);
      } finally {
        warn.mockRestore();
      }
    });

    it("layout: defaults edges to [] and viewport to identity when omitted", () => {
      const data: FlowData = {
        kind: "layout",
        nodes: [makeNode("a")],
      };
      setFlowData(data);

      expect(flowState.edges).toEqual([]);
      expect(flowState.viewport).toEqual({ x: 0, y: 0, zoom: 1 });
    });

    it("layout: mirrors top-level Node fields and actions into data", () => {
      const data: FlowData = {
        kind: "layout",
        nodes: [
          {
            ...makeNode("a", {
              title: "Node A",
              subTitle: "subtitle A",
              description: "desc A",
              status: "done",
            }),
            actions: [{ actionId: "run", label: "Run" }],
          },
        ],
      };
      setFlowData(data);

      expect(flowState.nodes[0].data).toMatchObject({
        title: "Node A",
        subTitle: "subtitle A",
        description: "desc A",
        status: "done",
        actions: [{ actionId: "run", label: "Run" }],
      });
    });

    it("applies positioned nodes when kind=hierarchy (no edge derivation)", () => {
      const data: FlowData = {
        kind: "hierarchy",
        nodes: [
          { id: "root", type: "regular", title: "Root", data: {} },
          { id: "child", type: "regular", title: "Child", data: {} },
        ],
      };
      setFlowData(data);

      expect(flowState.nodes.map((n) => n.title)).toEqual(["Root", "Child"]);
      expect(flowState.edges).toEqual([]);
    });

    it("hierarchy: uses the explicit edges", () => {
      const explicit = [makeEdge("custom", "root", "child")];
      const data: FlowData = {
        kind: "hierarchy",
        nodes: [
          { id: "root", type: "regular", title: "Root", data: {} },
          { id: "child", type: "regular", title: "Child", data: {} },
        ],
        edges: explicit,
      };
      setFlowData(data);

      expect(flowState.edges).toEqual(explicit);
    });

    it("hierarchy: explicit viewport overrides derived viewport", () => {
      const data: FlowData = {
        kind: "hierarchy",
        nodes: [{ id: "a", type: "regular", title: "A", data: {} }],
        viewport: { x: 100, y: 200, zoom: 0.5 },
      };
      setFlowData(data);
      expect(flowState.viewport).toEqual({ x: 100, y: 200, zoom: 0.5 });
    });
  });

  describe("addNode", () => {
    it("pushes a node onto the list", () => {
      addNode(makeNode("a"));
      expect(flowState.nodes).toHaveLength(1);
      expect(flowState.nodes[0].id).toBe("a");
    });

    it("preserves insertion order across multiple adds", () => {
      addNode(makeNode("a"));
      addNode(makeNode("b"));
      expect(flowState.nodes.map((n) => n.id)).toEqual(["a", "b"]);
    });
  });

  describe("removeNode", () => {
    beforeEach(() => {
      flowState.nodes = [makeNode("a"), makeNode("b"), makeNode("c")];
      flowState.edges = [
        makeEdge("e1", "a", "b"),
        makeEdge("e2", "b", "c"),
        makeEdge("e3", "a", "c"),
      ];
      flowState.selectedNodeIds = ["a", "b"];
    });

    it("removes the node", () => {
      removeNode("b");
      expect(flowState.nodes.map((n) => n.id)).toEqual(["a", "c"]);
    });

    it("removes all edges connected to the node as source or target", () => {
      removeNode("b");
      expect(flowState.edges.map((e) => e.id)).toEqual(["e3"]);
    });

    it("removes the node from selection", () => {
      removeNode("b");
      expect(flowState.selectedNodeIds).toEqual(["a"]);
    });

    it("is a no-op when the id does not exist", () => {
      removeNode("missing");
      expect(flowState.nodes).toHaveLength(3);
      expect(flowState.edges).toHaveLength(3);
      expect(flowState.selectedNodeIds).toEqual(["a", "b"]);
    });
  });

  describe("updateNodePosition", () => {
    it("updates position for an existing node", () => {
      flowState.nodes = [makeNode("a", { position: { x: 0, y: 0 } })];
      updateNodePosition("a", { x: 42, y: 24 });
      expect(flowState.nodes[0].position).toEqual({ x: 42, y: 24 });
    });

    it("is a no-op when the node does not exist", () => {
      flowState.nodes = [makeNode("a")];
      updateNodePosition("ghost", { x: 1, y: 1 });
      expect(flowState.nodes[0].position).toEqual({ x: 0, y: 0 });
    });
  });

  describe("updateNodeData", () => {
    it("merges new data keys with existing data", () => {
      flowState.nodes = [makeNode("a", { data: { foo: "Old", extra: 1 } })];
      updateNodeData("a", { foo: "New" });
      expect(flowState.nodes[0].data).toEqual({ foo: "New", extra: 1 });
    });

    it("adds new keys without dropping existing ones", () => {
      flowState.nodes = [makeNode("a", { data: { foo: "A" } })];
      updateNodeData("a", { bar: "Sub" });
      expect(flowState.nodes[0].data).toEqual({ foo: "A", bar: "Sub" });
    });

    it("is a no-op when the node does not exist", () => {
      flowState.nodes = [makeNode("a", { data: { foo: "A" } })];
      updateNodeData("ghost", { foo: "X" });
      expect(flowState.nodes[0].data).toEqual({ foo: "A" });
    });
  });

  describe("updateNodeField", () => {
    it("writes title to top-level and mirrors into data", () => {
      flowState.nodes = [makeNode("a", { title: "Old" })];
      updateNodeField("a", "title", "New");
      expect(flowState.nodes[0].title).toBe("New");
      expect(flowState.nodes[0].data.title).toBe("New");
    });

    it("writes subTitle to top-level and mirrors into data", () => {
      flowState.nodes = [makeNode("a")];
      updateNodeField("a", "subTitle", "Sub");
      expect(flowState.nodes[0].subTitle).toBe("Sub");
      expect(flowState.nodes[0].data.subTitle).toBe("Sub");
    });

    it("writes status to top-level and mirrors into data", () => {
      flowState.nodes = [makeNode("a")];
      updateNodeField("a", "status", "done");
      expect(flowState.nodes[0].status).toBe("done");
      expect(flowState.nodes[0].data.status).toBe("done");
    });

    it("writes description to top-level and mirrors into data", () => {
      flowState.nodes = [makeNode("a")];
      updateNodeField("a", "description", "Desc");
      expect(flowState.nodes[0].description).toBe("Desc");
      expect(flowState.nodes[0].data.description).toBe("Desc");
    });

    it("preserves other data keys when mirroring", () => {
      flowState.nodes = [makeNode("a", { data: { ringWaveOffset: 0.5, action: "validate" } })];
      updateNodeField("a", "title", "T");
      expect(flowState.nodes[0].data).toEqual({
        ringWaveOffset: 0.5,
        action: "validate",
        title: "T",
      });
    });

    it("is a no-op when the node does not exist", () => {
      flowState.nodes = [makeNode("a", { title: "Untouched" })];
      updateNodeField("ghost", "title", "X");
      expect(flowState.nodes[0].title).toBe("Untouched");
      expect(flowState.nodes[0].data).not.toHaveProperty("title");
    });

    it("does not mutate sibling nodes", () => {
      flowState.nodes = [makeNode("a", { title: "A" }), makeNode("b", { title: "B" })];
      updateNodeField("a", "title", "A2");
      expect(flowState.nodes[0].title).toBe("A2");
      expect(flowState.nodes[1].title).toBe("B");
    });
  });

  describe("addEdge", () => {
    it("appends a new edge", () => {
      addEdge(makeEdge("e1", "a", "b"));
      expect(flowState.edges).toHaveLength(1);
    });

    it("dedupes on (source, target) pair", () => {
      addEdge(makeEdge("e1", "a", "b"));
      addEdge(makeEdge("e2", "a", "b"));
      expect(flowState.edges).toHaveLength(1);
      expect(flowState.edges[0].id).toBe("e1");
    });

    it("allows distinct edges between different node pairs", () => {
      addEdge(makeEdge("e1", "a", "b"));
      addEdge(makeEdge("e2", "b", "a"));
      expect(flowState.edges).toHaveLength(2);
    });
  });

  describe("removeEdge", () => {
    it("removes the edge by id", () => {
      flowState.edges = [makeEdge("e1", "a", "b"), makeEdge("e2", "b", "c")];
      removeEdge("e1");
      expect(flowState.edges.map((e) => e.id)).toEqual(["e2"]);
    });

    it("is a no-op when the edge does not exist", () => {
      flowState.edges = [makeEdge("e1", "a", "b")];
      removeEdge("missing");
      expect(flowState.edges).toHaveLength(1);
    });
  });

  describe("selectNodes", () => {
    it("replaces the selected ids", () => {
      flowState.selectedNodeIds = ["a"];
      selectNodes(["b", "c"]);
      expect(flowState.selectedNodeIds).toEqual(["b", "c"]);
    });

    it("accepts an empty array to clear selection", () => {
      flowState.selectedNodeIds = ["a"];
      selectNodes([]);
      expect(flowState.selectedNodeIds).toEqual([]);
    });
  });

  describe("setViewport", () => {
    it("replaces the viewport", () => {
      const vp: Viewport = { x: 10, y: 20, zoom: 0.5 };
      setViewport(vp);
      expect(flowState.viewport).toEqual(vp);
    });
  });

  describe("restoreSnapshot", () => {
    it("replaces nodes, edges, and viewport in one atomic set", () => {
      restoreSnapshot({
        nodes: [makeNode("x")],
        edges: [makeEdge("ex", "x", "y")],
        viewport: { x: 1, y: 2, zoom: 3 },
      });
      expect(flowState.nodes.map((n) => n.id)).toEqual(["x"]);
      expect(flowState.edges.map((e) => e.id)).toEqual(["ex"]);
      expect(flowState.viewport).toEqual({ x: 1, y: 2, zoom: 3 });
    });
  });

  describe("applyNodeChanges", () => {
    it("applies xyflow node changes (position update)", () => {
      flowState.nodes = [makeNode("a", { position: { x: 0, y: 0 } })];
      const changes: NodeChange[] = [
        { id: "a", type: "position", position: { x: 50, y: 50 }, dragging: false },
      ];
      applyNodeChanges(changes);
      expect(flowState.nodes[0].position).toEqual({ x: 50, y: 50 });
    });

    it("applies removal changes", () => {
      flowState.nodes = [makeNode("a"), makeNode("b")];
      applyNodeChanges([{ id: "a", type: "remove" }]);
      expect(flowState.nodes.map((n) => n.id)).toEqual(["b"]);
    });
  });

  describe("applyEdgeChanges", () => {
    it("applies xyflow edge removal changes", () => {
      flowState.edges = [makeEdge("e1", "a", "b"), makeEdge("e2", "b", "c")];
      const changes: EdgeChange[] = [{ id: "e1", type: "remove" }];
      applyEdgeChanges(changes);
      expect(flowState.edges.map((e) => e.id)).toEqual(["e2"]);
    });
  });

  describe("resetFlow", () => {
    it("clears nodes, edges, selection, and restores identity viewport", () => {
      flowState.nodes = [makeNode("a")];
      flowState.edges = [makeEdge("e", "a", "b")];
      flowState.selectedNodeIds = ["a"];
      flowState.viewport = { x: 999, y: 999, zoom: 5 };

      resetFlow();

      expect(flowState.nodes).toEqual([]);
      expect(flowState.edges).toEqual([]);
      expect(flowState.selectedNodeIds).toEqual([]);
      expect(flowState.viewport).toEqual({ x: 0, y: 0, zoom: 1 });
    });
  });

  describe("clearElementSelection", () => {
    it("clears the `selected` flag on nodes and edges", () => {
      flowState.nodes = [{ ...makeNode("a"), selected: true } as FixedLayoutNode, makeNode("b")];
      flowState.edges = [{ ...makeEdge("e1", "a", "b"), selected: true } as FlowEdge];
      clearElementSelection();
      expect((flowState.nodes[0] as { selected?: boolean }).selected).toBe(false);
      expect((flowState.edges[0] as { selected?: boolean }).selected).toBe(false);
    });

    it("does not reassign the arrays when nothing is selected (avoids a render loop)", () => {
      flowState.nodes = [makeNode("a")];
      flowState.edges = [makeEdge("e1", "a", "b")];
      const nodesRef = flowState.nodes;
      const edgesRef = flowState.edges;
      clearElementSelection();
      expect(flowState.nodes).toBe(nodesRef);
      expect(flowState.edges).toBe(edgesRef);
    });
  });
});
