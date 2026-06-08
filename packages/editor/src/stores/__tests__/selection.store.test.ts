import { beforeEach, describe, expect, it } from "vitest";
import { selectionState, selectNode, selectEdge, resetSelection } from "../selection.store";

beforeEach(() => {
  resetSelection();
});

describe("selection.store", () => {
  it("starts with no selected node", () => {
    expect(selectionState.selectedNodeId).toBeNull();
  });

  describe("selectNode", () => {
    it("sets the selected node id", () => {
      selectNode("node-1");
      expect(selectionState.selectedNodeId).toBe("node-1");
    });

    it("replaces a previously selected node", () => {
      selectNode("node-1");
      selectNode("node-2");
      expect(selectionState.selectedNodeId).toBe("node-2");
    });

    it("accepts null to clear selection", () => {
      selectNode("node-1");
      selectNode(null);
      expect(selectionState.selectedNodeId).toBeNull();
    });
  });

  describe("selectEdge", () => {
    it("sets the selected edge id", () => {
      selectEdge("edge-1");
      expect(selectionState.selectedEdgeId).toBe("edge-1");
    });

    it("accepts null to clear the edge selection", () => {
      selectEdge("edge-1");
      selectEdge(null);
      expect(selectionState.selectedEdgeId).toBeNull();
    });
  });

  describe("node/edge mutual exclusivity", () => {
    it("selecting an edge clears the selected node", () => {
      selectNode("node-1");
      selectEdge("edge-1");
      expect(selectionState.selectedEdgeId).toBe("edge-1");
      expect(selectionState.selectedNodeId).toBeNull();
    });

    it("selecting a node clears the selected edge", () => {
      selectEdge("edge-1");
      selectNode("node-1");
      expect(selectionState.selectedNodeId).toBe("node-1");
      expect(selectionState.selectedEdgeId).toBeNull();
    });

    it("never holds a node and an edge at the same time across a swap", () => {
      selectNode("node-1");
      selectEdge("edge-1");
      selectNode("node-2");
      expect(selectionState.selectedNodeId).toBe("node-2");
      expect(selectionState.selectedEdgeId).toBeNull();
    });
  });

  describe("resetSelection", () => {
    it("clears both node and edge selection", () => {
      selectNode("node-1");
      resetSelection();
      expect(selectionState.selectedNodeId).toBeNull();
      expect(selectionState.selectedEdgeId).toBeNull();
    });

    it("clears an edge selection too", () => {
      selectEdge("edge-1");
      resetSelection();
      expect(selectionState.selectedEdgeId).toBeNull();
    });

    it("is idempotent when nothing is selected", () => {
      resetSelection();
      resetSelection();
      expect(selectionState.selectedNodeId).toBeNull();
      expect(selectionState.selectedEdgeId).toBeNull();
    });
  });
});
