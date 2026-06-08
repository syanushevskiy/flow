import { beforeEach, describe, expect, it } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { EditorSidebar } from "../editor-sidebar";
import { resetEditor } from "../../stores/reset-editor";
import { resetFlow, flowState } from "../../stores/flow.store";
import { selectNode, selectEdge, resetSelection } from "../../stores/selection.store";
import { setMode } from "../../stores/tool.store";

const NODE_A = { id: "a", type: "regular", title: "Node A", position: { x: 0, y: 0 }, data: {} };
const EDGE_1 = { id: "e1", source: "a", target: "b", type: "animated", label: "Approve" };

beforeEach(() => {
  resetEditor();
  resetFlow();
  resetSelection();
});

describe("EditorSidebar (Properties drawer)", () => {
  it("renders no drawer when nothing is selected", () => {
    render(<EditorSidebar />);
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(screen.queryByText("Properties")).not.toBeInTheDocument();
  });

  it("opens the drawer with the node form when a node is selected", () => {
    flowState.nodes = [NODE_A];
    selectNode("a");
    render(<EditorSidebar />);
    expect(screen.getByRole("dialog")).toBeInTheDocument();
    expect(screen.getByText("Properties")).toBeInTheDocument();
    expect(screen.getByDisplayValue("Node A")).toBeInTheDocument();
  });

  it("shows the node form read-only (no Save) in display mode", () => {
    flowState.nodes = [NODE_A];
    selectNode("a");
    render(<EditorSidebar />); // default mode is read/display
    expect(screen.getByDisplayValue("Node A")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Save" })).not.toBeInTheDocument();
  });

  it("shows the node form with Save in edit mode", () => {
    flowState.nodes = [NODE_A];
    selectNode("a");
    setMode("edit");
    render(<EditorSidebar />);
    expect(screen.getByRole("button", { name: "Save" })).toBeInTheDocument();
  });

  it("closes the drawer after saving", async () => {
    flowState.nodes = [NODE_A];
    selectNode("a");
    setMode("edit");
    render(<EditorSidebar />);
    expect(screen.getByRole("dialog")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Save" }));
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
  });

  it("opens the drawer with the edge form when an edge is selected", () => {
    flowState.edges = [EDGE_1];
    selectEdge("e1");
    render(<EditorSidebar />);
    expect(screen.getByRole("dialog")).toBeInTheDocument();
    expect(screen.getByText("Label")).toBeInTheDocument();
    expect(screen.getByDisplayValue("Approve")).toBeInTheDocument();
    // node-only fields are not shown for an edge
    expect(screen.queryByText("Subtitle")).not.toBeInTheDocument();
  });

  it("swaps from the node form to the edge form when selection changes", () => {
    flowState.nodes = [NODE_A];
    flowState.edges = [EDGE_1];
    selectNode("a");
    const { rerender } = render(<EditorSidebar />);
    expect(screen.getByDisplayValue("Node A")).toBeInTheDocument();

    selectEdge("e1");
    rerender(<EditorSidebar />);
    expect(screen.getByDisplayValue("Approve")).toBeInTheDocument();
    expect(screen.queryByDisplayValue("Node A")).not.toBeInTheDocument();
  });
});
