import { beforeEach, describe, expect, it } from "vitest";
import {
  editModeState,
  setEditSnapshot,
  setEditingNode,
  resetEditMode,
  type EditSnapshot,
} from "../edit-mode.store";

const snapshotFixture: EditSnapshot = {
  nodes: [{ id: "a", type: "regular", position: { x: 0, y: 0 }, data: { label: "A" } }],
  edges: [],
  viewport: { x: 0, y: 0, zoom: 1 },
};

beforeEach(() => {
  resetEditMode();
});

describe("edit-mode.store", () => {
  it("starts with no snapshot and no active field edit", () => {
    expect(editModeState.editSnapshot).toBeNull();
    expect(editModeState.editingNodeId).toBeNull();
    expect(editModeState.editingField).toBeNull();
  });

  describe("setEditSnapshot", () => {
    it("stores a snapshot", () => {
      setEditSnapshot(snapshotFixture);
      expect(editModeState.editSnapshot).toEqual(snapshotFixture);
    });

    it("accepts null to clear the snapshot", () => {
      setEditSnapshot(snapshotFixture);
      setEditSnapshot(null);
      expect(editModeState.editSnapshot).toBeNull();
    });
  });

  describe("setEditingNode", () => {
    it("sets editing node id and field together", () => {
      setEditingNode("a", "title");
      expect(editModeState.editingNodeId).toBe("a");
      expect(editModeState.editingField).toBe("title");
    });

    it("switches from title to subtitle on the same node", () => {
      setEditingNode("a", "title");
      setEditingNode("a", "subtitle");
      expect(editModeState.editingField).toBe("subtitle");
    });

    it("clears both when passed (null, null)", () => {
      setEditingNode("a", "title");
      setEditingNode(null, null);
      expect(editModeState.editingNodeId).toBeNull();
      expect(editModeState.editingField).toBeNull();
    });
  });

  describe("resetEditMode", () => {
    it("clears snapshot and editing fields", () => {
      setEditSnapshot(snapshotFixture);
      setEditingNode("a", "title");

      resetEditMode();

      expect(editModeState.editSnapshot).toBeNull();
      expect(editModeState.editingNodeId).toBeNull();
      expect(editModeState.editingField).toBeNull();
    });
  });
});
