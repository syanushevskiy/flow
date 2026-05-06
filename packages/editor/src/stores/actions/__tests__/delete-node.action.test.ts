import { beforeEach, describe, expect, it } from "vitest";
import type { FlowEdge, FixedLayoutNode } from "com.db.tws.xsight.flow.core";
import { flowState, resetFlow } from "../../flow.store";
import { selectionState, selectNode, resetSelection } from "../../selection.store";
import { historyState } from "../../history.store";
import { deleteNodeWithHistory } from "../delete-node.action";

const node = (id: string): FixedLayoutNode => ({
  id,
  type: "regular",
  title: id,
  position: { x: 0, y: 0 },
  data: {},
});

const edge = (id: string, source: string, target: string): FlowEdge => ({
  id,
  source,
  target,
});

beforeEach(() => {
  resetFlow();
  resetSelection();
  historyState.past = [];
  historyState.future = [];
});

describe("deleteNodeWithHistory", () => {
  it("removes the node, its connected edges, and records a history entry", () => {
    flowState.nodes = [node("a"), node("b"), node("c")];
    flowState.edges = [edge("e1", "a", "b"), edge("e2", "b", "c"), edge("e3", "a", "c")];

    deleteNodeWithHistory("b");

    expect(flowState.nodes.map((n) => n.id)).toEqual(["a", "c"]);
    expect(flowState.edges.map((e) => e.id)).toEqual(["e3"]);
    expect(historyState.past).toHaveLength(1);
    expect(historyState.past[0].type).toBe("DELETE_NODE");
  });

  it("stores the deleted node and its connected edges in the history entry", () => {
    flowState.nodes = [node("a"), node("b")];
    flowState.edges = [edge("e1", "a", "b")];

    deleteNodeWithHistory("b");

    const record = historyState.past[0];
    expect(record.data.node).toMatchObject({ id: "b" });
    expect(record.data.edges).toEqual([edge("e1", "a", "b")]);
    expect(typeof record.timestamp).toBe("number");
  });

  it("clears selection when the deleted node was selected", () => {
    flowState.nodes = [node("a")];
    selectNode("a");

    deleteNodeWithHistory("a");

    expect(selectionState.selectedNodeId).toBeNull();
  });

  it("leaves selection untouched when a different node was selected", () => {
    flowState.nodes = [node("a"), node("b")];
    selectNode("a");

    deleteNodeWithHistory("b");

    expect(selectionState.selectedNodeId).toBe("a");
  });

  it("is a no-op when the node does not exist", () => {
    flowState.nodes = [node("a")];
    flowState.edges = [edge("e1", "a", "b")];

    deleteNodeWithHistory("ghost");

    expect(flowState.nodes).toHaveLength(1);
    expect(flowState.edges).toHaveLength(1);
    expect(historyState.past).toHaveLength(0);
  });
});
