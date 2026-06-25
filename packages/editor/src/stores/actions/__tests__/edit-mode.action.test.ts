import { beforeEach, describe, expect, it } from "vitest";
import type { FlowEdge, FixedLayoutNode } from "com.db.tws.xsight.flow.api";
import { flowState, resetFlow } from "../../flow.store";
import { toolState, resetTool, setMode } from "../../tool.store";
import { editModeState, resetEditMode, type EditSnapshot } from "../../edit-mode.store";
import {
  startEditMode,
  cancelEditMode,
  saveEditMode,
  enterEditMode,
  exitEditMode,
} from "../edit-mode.action";

const node = (id: string, x = 0, y = 0): FixedLayoutNode => ({
  id,
  type: "regular",
  title: id,
  position: { x, y },
  data: {},
});

const edge = (id: string, source: string, target: string): FlowEdge => ({
  id,
  source,
  target,
});

beforeEach(() => {
  resetFlow();
  resetTool();
  resetEditMode();
});

describe("enterEditMode", () => {
  it("saves the previous mode and switches to edit when not already in edit", () => {
    setMode("submit");
    const snap: EditSnapshot = { nodes: [], edges: [], viewport: { x: 0, y: 0, zoom: 1 } };

    enterEditMode(snap);

    expect(toolState.mode).toBe("edit");
    expect(toolState.previousMode).toBe("submit");
    expect(editModeState.editSnapshot).toEqual(snap);
  });

  it("does not overwrite previousMode when already in edit", () => {
    setMode("submit");
    enterEditMode({ nodes: [], edges: [], viewport: { x: 0, y: 0, zoom: 1 } });
    const firstPrevious = toolState.previousMode;

    enterEditMode({ nodes: [node("x")], edges: [], viewport: { x: 0, y: 0, zoom: 1 } });

    expect(toolState.previousMode).toBe(firstPrevious);
    expect(editModeState.editSnapshot?.nodes.map((n) => n.id)).toEqual(["x"]);
  });
});

describe("exitEditMode", () => {
  it("restores the previous mode when one was stored", () => {
    setMode("submit");
    enterEditMode({ nodes: [], edges: [], viewport: { x: 0, y: 0, zoom: 1 } });

    exitEditMode();

    expect(toolState.mode).toBe("submit");
    expect(toolState.previousMode).toBeNull();
  });

  it("falls back to read mode when no previous mode was stored", () => {
    toolState.mode = "edit";
    toolState.previousMode = null;

    exitEditMode();

    expect(toolState.mode).toBe("read");
  });

  it("clears all edit-mode scratch state", () => {
    enterEditMode({
      nodes: [node("a")],
      edges: [],
      viewport: { x: 0, y: 0, zoom: 1 },
    });
    editModeState.editingNodeId = "a";
    editModeState.editingField = "title";

    exitEditMode();

    expect(editModeState.editSnapshot).toBeNull();
    expect(editModeState.editingNodeId).toBeNull();
    expect(editModeState.editingField).toBeNull();
  });
});

describe("startEditMode", () => {
  it("clones the current flow state into the edit snapshot", () => {
    flowState.nodes = [node("a", 1, 2)];
    flowState.edges = [edge("e", "a", "b")];
    flowState.viewport = { x: 5, y: 5, zoom: 2 };

    startEditMode();

    const snap = editModeState.editSnapshot;
    expect(snap).not.toBeNull();
    expect(snap?.nodes).toEqual(flowState.nodes);
    expect(snap?.edges).toEqual(flowState.edges);
    expect(snap?.viewport).toEqual(flowState.viewport);
  });

  it("produces a deep copy so mutations to flowState do not leak into the snapshot", () => {
    flowState.nodes = [node("a")];

    startEditMode();
    flowState.nodes[0].position.x = 999;

    expect(editModeState.editSnapshot?.nodes[0].position.x).toBe(0);
  });

  it("enters edit mode", () => {
    setMode("read");
    startEditMode();
    expect(toolState.mode).toBe("edit");
    expect(toolState.previousMode).toBe("read");
  });
});

describe("cancelEditMode", () => {
  it("restores the snapshot back onto flowState", () => {
    flowState.nodes = [node("a", 0, 0)];
    flowState.edges = [];
    flowState.viewport = { x: 0, y: 0, zoom: 1 };

    startEditMode();
    flowState.nodes[0].position.x = 500;
    flowState.nodes.push(node("b"));

    cancelEditMode();

    expect(flowState.nodes.map((n) => n.id)).toEqual(["a"]);
    expect(flowState.nodes[0].position.x).toBe(0);
  });

  it("exits edit mode after restoring", () => {
    setMode("read");
    startEditMode();
    cancelEditMode();
    expect(toolState.mode).toBe("read");
  });

  it("exits edit mode even if no snapshot was stored", () => {
    toolState.mode = "edit";
    toolState.previousMode = "read";
    editModeState.editSnapshot = null;

    cancelEditMode();

    expect(toolState.mode).toBe("read");
  });
});

describe("saveEditMode", () => {
  it("returns the current flow as authoring FlowData (no kind/viewport, position stripped)", () => {
    flowState.nodes = [node("a", 10, 20)];
    flowState.edges = [edge("e", "a", "b")];
    flowState.viewport = { x: 1, y: 2, zoom: 3 };

    startEditMode();
    const data = saveEditMode();

    expect(data).not.toHaveProperty("kind");
    expect(data).not.toHaveProperty("viewport");
    expect(data.nodes.map((n) => n.id)).toEqual(["a"]);
    expect(data.nodes[0]).not.toHaveProperty("position");
    expect(data.edges).toEqual([edge("e", "a", "b")]);
  });

  it("round-trips form and subflowId as a detached deep copy", () => {
    const form = {
      schema: { type: "object", properties: { id: { title: "ID", default: "x" } } },
      uiSchema: { id: { "ui:widget": "textarea" } },
    };
    flowState.nodes = [{ ...node("a"), subflowId: "s", form }];
    startEditMode();

    const data = saveEditMode();
    expect(data.nodes[0].form).toEqual(form);
    expect(data.nodes[0].subflowId).toBe("s");
    // node `data` was removed from the wire shape — it must never be emitted
    expect(data.nodes[0]).not.toHaveProperty("data");

    // deep copy: mutating the live node must not touch the saved payload
    (flowState.nodes[0].form as { schema: { type?: string } }).schema.type = "CHANGED";
    expect((data.nodes[0].form as { schema: { type?: string } }).schema.type).toBe("object");
  });

  it("exits edit mode after returning", () => {
    setMode("read");
    startEditMode();
    saveEditMode();
    expect(toolState.mode).toBe("read");
    expect(editModeState.editSnapshot).toBeNull();
  });
});
