import { beforeEach, describe, expect, it } from "vitest";
import { selectionState, selectNode, resetSelection } from "../selection.store";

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

  describe("resetSelection", () => {
    it("clears the selection", () => {
      selectNode("node-1");
      resetSelection();
      expect(selectionState.selectedNodeId).toBeNull();
    });

    it("is idempotent when nothing is selected", () => {
      resetSelection();
      resetSelection();
      expect(selectionState.selectedNodeId).toBeNull();
    });
  });
});
