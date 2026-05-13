import { beforeEach, describe, expect, it } from "vitest";
import type { FlowData, FixedLayoutNode } from "com.db.tws.xsight.flow.api";
import {
  flowState,
  setFlowData,
  setHierarchy,
  addNode,
  removeNode,
  updateNodePosition,
  getIsDirty,
  restorePristine,
  resetFlow,
} from "../flow.store";

beforeEach(() => {
  resetFlow();
});

const seed: FlowData = {
  kind: "layout",
  nodes: [
    { id: "a", type: "regular", title: "A", position: { x: 0, y: 0 }, data: { title: "A" } },
    { id: "b", type: "regular", title: "B", position: { x: 100, y: 0 }, data: { title: "B" } },
  ],
  edges: [{ id: "a->b", source: "a", target: "b" }],
};

describe("pristine snapshot + restorePristine", () => {
  it("captures pristine on setFlowData (layout kind)", () => {
    setFlowData(seed);
    expect(flowState.pristine).not.toBeNull();
    expect(flowState.pristine?.nodes).toHaveLength(2);
    expect(flowState.pristine?.edges).toHaveLength(1);
  });

  it("captures pristine on setHierarchy", () => {
    setHierarchy([
      { id: "h1", type: "regular", title: "H1", data: {} },
      { id: "h2", type: "regular", title: "H2", data: {} },
    ]);
    expect(flowState.pristine).not.toBeNull();
    expect(flowState.pristine?.nodes).toHaveLength(2);
  });

  it("captures pristine on setFlowData (hierarchy kind)", () => {
    setFlowData({
      kind: "hierarchy",
      nodes: [{ id: "h1", type: "regular", title: "H1", data: {} }],
    });
    expect(flowState.pristine).not.toBeNull();
  });

  it("isDirty is false right after load", () => {
    setFlowData(seed);
    expect(getIsDirty(flowState)).toBe(false);
  });

  it("isDirty becomes true after adding a node", () => {
    setFlowData(seed);
    addNode({
      id: "c",
      type: "regular",
      title: "C",
      position: { x: 200, y: 0 },
      data: { title: "C" },
    } as FixedLayoutNode);
    expect(getIsDirty(flowState)).toBe(true);
  });

  it("isDirty becomes true after removing a node", () => {
    setFlowData(seed);
    removeNode("a");
    expect(getIsDirty(flowState)).toBe(true);
  });

  it("isDirty becomes true after moving a node", () => {
    setFlowData(seed);
    updateNodePosition("a", { x: 999, y: 999 });
    expect(getIsDirty(flowState)).toBe(true);
  });

  it("restorePristine returns to the captured snapshot", () => {
    setFlowData(seed);
    updateNodePosition("a", { x: 999, y: 999 });
    removeNode("b");
    expect(getIsDirty(flowState)).toBe(true);

    restorePristine();

    expect(flowState.nodes).toHaveLength(2);
    expect(flowState.nodes.find((n) => n.id === "a")?.position).toEqual({ x: 0, y: 0 });
    expect(flowState.edges).toHaveLength(1);
    expect(getIsDirty(flowState)).toBe(false);
  });

  it("restorePristine clears the selection", () => {
    setFlowData(seed);
    flowState.selectedNodeIds = ["a", "b"];
    restorePristine();
    expect(flowState.selectedNodeIds).toEqual([]);
  });

  it("restorePristine falls back to resetFlow when never loaded (default state)", () => {
    addNode({
      id: "x",
      type: "regular",
      title: "X",
      position: { x: 0, y: 0 },
      data: {},
    } as FixedLayoutNode);
    expect(flowState.nodes).toHaveLength(1);
    expect(flowState.pristine).toBeNull();

    restorePristine();

    expect(flowState.nodes).toEqual([]);
    expect(flowState.edges).toEqual([]);
  });

  it("resetFlow also clears the pristine snapshot", () => {
    setFlowData(seed);
    expect(flowState.pristine).not.toBeNull();
    resetFlow();
    expect(flowState.pristine).toBeNull();
  });

  it("getIsDirty returns true for default state when nodes exist without pristine", () => {
    addNode({
      id: "orphan",
      type: "regular",
      title: "O",
      position: { x: 0, y: 0 },
      data: {},
    } as FixedLayoutNode);
    expect(flowState.pristine).toBeNull();
    expect(getIsDirty(flowState)).toBe(true);
  });

  it("getIsDirty returns false for default state with no nodes and no pristine", () => {
    expect(flowState.pristine).toBeNull();
    expect(getIsDirty(flowState)).toBe(false);
  });

  it("viewport changes do not flip isDirty", () => {
    setFlowData(seed);
    flowState.viewport = { x: 500, y: 500, zoom: 2 };
    expect(getIsDirty(flowState)).toBe(false);
  });
});
