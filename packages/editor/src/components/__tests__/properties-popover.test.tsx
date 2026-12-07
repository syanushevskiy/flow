import { beforeEach, describe, expect, it } from "vitest";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { ReactFlow, ReactFlowProvider } from "@xyflow/react";
import { useSnapshot } from "valtio";
import type { FixedLayoutNode, FlowEdge } from "com.db.tws.xsight.flow.api";
import { PropertiesPopover } from "../properties-popover";
import { resetEditor } from "../../stores/reset-editor";
import { flowState, resetFlow } from "../../stores/flow.store";
import {
  resetSelection,
  selectEdge,
  selectNode,
  selectionState,
} from "../../stores/selection.store";
import { setMode } from "../../stores/tool.store";

const NODE_A: FixedLayoutNode = {
  id: "a",
  type: "regular",
  title: "Node A",
  position: { x: 0, y: 0 },
  data: {},
};
const NODE_B: FixedLayoutNode = {
  id: "b",
  type: "regular",
  title: "Node B",
  position: { x: 300, y: 0 },
  data: {},
};
const EDGE_1: FlowEdge = { id: "e1", source: "a", target: "b", type: "default", label: "Approve" };

/** The popover reads React Flow's store, so it must sit inside a live canvas. */
function Canvas() {
  const snap = useSnapshot(flowState);
  return (
    <div style={{ width: 800, height: 600 }}>
      <ReactFlow nodes={snap.nodes as FixedLayoutNode[]} edges={snap.edges as FlowEdge[]}>
        <PropertiesPopover />
      </ReactFlow>
    </div>
  );
}

const mount = () =>
  render(
    <ReactFlowProvider>
      <Canvas />
      <button type="button">Outside toolbar</button>
    </ReactFlowProvider>,
  );

/**
 * valtio notifies subscribers in a microtask, so a store write (selection
 * reset, node update) re-renders one tick later — let it land inside act.
 */
const flush = () => act(async () => {});

/** Run a store-mutating interaction and let the resulting render land. */
const step = async (fn: () => void) => {
  await act(async () => fn());
};

const popover = () => screen.queryByTestId("properties-popover");
const titleInput = () =>
  document.querySelector<HTMLInputElement>('[data-source="top:title"] input')!;
const titleOf = (id: string) => flowState.nodes.find((n) => n.id === id)?.title;

beforeEach(() => {
  resetEditor();
  resetFlow();
  resetSelection();
  flowState.nodes = [NODE_A, NODE_B];
  flowState.edges = [EDGE_1];
});

describe("PropertiesPopover", () => {
  describe("view mode (not editing)", () => {
    it("opens next to the selected node, read-only: same fields, disabled, no Save", () => {
      selectNode("a");
      mount();
      const panel = popover()!;
      expect(panel).toHaveAccessibleName("Node properties");
      expect(panel).toHaveAttribute("data-readonly", "true");
      expect(panel.closest(".react-flow__canvas-anchor")).toHaveAttribute("data-id", "a");
      expect(titleInput()).toHaveValue("Node A");
      expect(titleInput()).toBeDisabled();
      expect(screen.queryByRole("button", { name: "Save" })).not.toBeInTheDocument();
      expect(screen.queryByRole("button", { name: "Cancel" })).not.toBeInTheDocument();
    });

    it("opens at the selected edge, read-only", () => {
      selectEdge("e1");
      mount();
      expect(popover()).toHaveAccessibleName("Edge properties");
      expect(screen.getByDisplayValue("Approve")).toBeDisabled();
      expect(screen.queryByRole("button", { name: "Save" })).not.toBeInTheDocument();
    });

    it("still closes with × and Escape, and can still be moved and expanded", async () => {
      selectNode("a");
      mount();
      expect(screen.getByRole("button", { name: "Move panel" })).toBeInTheDocument();
      expect(screen.getByRole("button", { name: "Expand panel" })).toBeInTheDocument();
      await step(() => fireEvent.keyDown(document.body, { key: "Escape" }));
      expect(popover()).not.toBeInTheDocument();

      await step(() => selectNode("a"));
      await step(() => fireEvent.click(screen.getByRole("button", { name: "Close properties" })));
      expect(popover()).not.toBeInTheDocument();
    });

    it("turns editable in place when edit mode starts", async () => {
      selectNode("a");
      mount();
      expect(titleInput()).toBeDisabled();
      await step(() => setMode("edit"));
      expect(popover()).toHaveAccessibleName("Edit node");
      expect(titleInput()).toBeEnabled();
      expect(screen.getByRole("button", { name: "Save" })).toBeInTheDocument();
    });
  });

  it("renders nothing with no selection", () => {
    mount();
    expect(popover()).not.toBeInTheDocument();
  });

  it("renders nothing in edit mode with no selection", () => {
    setMode("edit");
    mount();
    expect(popover()).not.toBeInTheDocument();
  });

  it("opens next to the selected node with its values and a Save button", () => {
    setMode("edit");
    selectNode("a");
    const { container } = mount();
    const panel = popover()!;
    expect(panel).toHaveAttribute("role", "dialog");
    expect(panel).toHaveAccessibleName("Edit node");
    expect(panel).toHaveAttribute("data-anchor-kind", "node");
    expect(panel).toHaveAttribute("data-anchor-id", "a");
    expect(screen.getByDisplayValue("Node A")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Save" })).toBeInTheDocument();
    // Anchored to the node in the canvas's top layer: inside the React Flow
    // root, outside the renderer — so above the canvas panels, which React
    // Flow stacks over its whole renderer.
    const anchor = panel.closest(".react-flow__canvas-anchor");
    expect(anchor).toHaveAttribute("data-kind", "node");
    expect(anchor).toHaveAttribute("data-id", "a");
    expect(container.querySelector(".react-flow")).toContainElement(panel);
    expect(container.querySelector(".react-flow__renderer")).not.toContainElement(panel);
  });

  it("opens 50rem wide, never wider than the canvas", () => {
    setMode("edit");
    selectNode("a");
    mount();
    const panel = popover()!;
    expect(panel).toHaveClass("w-[50rem]");
    // jsdom has no layout, so the canvas reports no size: no cap is set.
    // (In a browser the cap is the canvas width minus its margins.)
    expect(panel.style.width).toBe("");
  });

  it("opens at the selected edge with its label and the endpoints as subtitle", () => {
    setMode("edit");
    selectEdge("e1");
    mount();
    const panel = popover()!;
    expect(panel).toHaveAccessibleName("Edit edge");
    expect(panel).toHaveAttribute("data-anchor-kind", "edge");
    const anchor = panel.closest(".react-flow__canvas-anchor");
    expect(anchor).toHaveAttribute("data-kind", "edge");
    expect(anchor).toHaveAttribute("data-id", "e1");
    expect(screen.getByText("Node A → Node B")).toBeInTheDocument();
    expect(screen.getByDisplayValue("Approve")).toBeInTheDocument();
  });

  it("Save writes the values and closes", async () => {
    setMode("edit");
    selectNode("a");
    mount();
    fireEvent.change(titleInput(), { target: { value: "Renamed" } });
    await step(() => fireEvent.click(screen.getByRole("button", { name: "Save" })));
    expect(titleOf("a")).toBe("Renamed");
    expect(selectionState.selectedNodeId).toBeNull();
    expect(popover()).not.toBeInTheDocument();
  });

  it("Cancel closes without saving", async () => {
    setMode("edit");
    selectNode("a");
    mount();
    fireEvent.change(titleInput(), { target: { value: "Discarded" } });
    await step(() => fireEvent.click(screen.getByRole("button", { name: "Cancel" })));
    expect(titleOf("a")).toBe("Node A");
    expect(popover()).not.toBeInTheDocument();
  });

  it("the × button closes without saving", async () => {
    setMode("edit");
    selectNode("a");
    mount();
    fireEvent.change(titleInput(), { target: { value: "Discarded" } });
    await step(() => fireEvent.click(screen.getByRole("button", { name: "Close properties" })));
    expect(titleOf("a")).toBe("Node A");
    expect(popover()).not.toBeInTheDocument();
  });

  it("Escape closes without saving", async () => {
    setMode("edit");
    selectNode("a");
    mount();
    fireEvent.change(titleInput(), { target: { value: "Discarded" } });
    await step(() => fireEvent.keyDown(titleInput(), { key: "Escape" }));
    expect(titleOf("a")).toBe("Node A");
    expect(popover()).not.toBeInTheDocument();
  });

  it("an Escape another layer already handled (defaultPrevented) leaves it open", async () => {
    setMode("edit");
    selectNode("a");
    mount();
    const event = new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true });
    event.preventDefault();
    await step(() => document.dispatchEvent(event));
    expect(popover()).toBeInTheDocument();
  });

  it("a press outside the canvas dismisses it", async () => {
    setMode("edit");
    selectNode("a");
    mount();
    await step(() =>
      fireEvent.pointerDown(screen.getByRole("button", { name: "Outside toolbar" })),
    );
    expect(selectionState.selectedNodeId).toBeNull();
    expect(popover()).not.toBeInTheDocument();
  });

  it("a press on a node's action buttons dismisses it, so the Actions menu never opens under it", async () => {
    setMode("edit");
    selectNode("a");
    const { container } = mount();
    // Stands for a node's footer (`NodeActions`), whose buttons stop the
    // press before React Flow sees it.
    const footer = document.createElement("div");
    footer.setAttribute("data-node-actions", "");
    container.querySelector(".react-flow__node")!.appendChild(footer);
    await step(() => fireEvent.pointerDown(footer));
    expect(selectionState.selectedNodeId).toBeNull();
    expect(popover()).not.toBeInTheDocument();
  });

  it("a press inside the popover keeps it open", async () => {
    setMode("edit");
    selectNode("a");
    mount();
    await step(() => fireEvent.pointerDown(titleInput()));
    expect(popover()).toBeInTheDocument();
  });

  it("a press on the canvas pane is left to React Flow (no dismissal of its own)", async () => {
    setMode("edit");
    selectNode("a");
    const { container } = mount();
    await step(() => fireEvent.pointerDown(container.querySelector(".react-flow")!));
    expect(selectionState.selectedNodeId).toBe("a");
  });

  it("moves to another node when the selection changes, with fresh values", async () => {
    setMode("edit");
    selectNode("a");
    mount();
    fireEvent.change(titleInput(), { target: { value: "Half-typed" } });
    await step(() => selectNode("b"));
    expect(popover()).toHaveAttribute("data-anchor-id", "b");
    expect(screen.getByDisplayValue("Node B")).toBeInTheDocument();
    expect(screen.queryByDisplayValue("Half-typed")).not.toBeInTheDocument();
  });

  it("keeps typed values when the node only moves", async () => {
    setMode("edit");
    selectNode("a");
    mount();
    fireEvent.change(titleInput(), { target: { value: "Half-typed" } });
    await step(() => {
      flowState.nodes = flowState.nodes.map((n) =>
        n.id === "a" ? { ...n, position: { x: 40, y: 40 } } : n,
      );
    });
    await flush();
    expect(titleInput().value).toBe("Half-typed");
  });

  it("turns read-only in place when edit mode is left", async () => {
    setMode("edit");
    selectNode("a");
    mount();
    await step(() => setMode("read"));
    expect(popover()).toHaveAccessibleName("Node properties");
    expect(titleInput()).toBeDisabled();
    expect(screen.queryByRole("button", { name: "Save" })).not.toBeInTheDocument();
  });

  it("closes when the selected node is deleted", async () => {
    setMode("edit");
    selectNode("a");
    mount();
    await step(() => {
      flowState.nodes = flowState.nodes.filter((n) => n.id !== "a");
    });
    expect(popover()).not.toBeInTheDocument();
  });
});
