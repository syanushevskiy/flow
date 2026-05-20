import { beforeEach, describe, expect, it } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { EditorSidebar } from "../editor-sidebar";
import { resetEditor } from "../../stores/reset-editor";
import { resetFlow, flowState } from "../../stores/flow.store";
import { selectNode } from "../../stores/selection.store";
import { setMode } from "../../stores/tool.store";

beforeEach(() => {
  resetEditor();
  resetFlow();
});

describe("EditorSidebar", () => {
  it("renders with the default 'Select a node to edit' message", () => {
    render(<EditorSidebar />);
    expect(screen.getByText("Select a node to edit")).toBeInTheDocument();
  });

  it("shows the selected node title and type", () => {
    flowState.nodes = [
      {
        id: "a",
        type: "regular",
        title: "Node A",
        position: { x: 0, y: 0 },
        data: {},
      },
    ];
    selectNode("a");
    render(<EditorSidebar />);
    expect(screen.getByText("Node A")).toBeInTheDocument();
    expect(screen.getByText(/Type:/)).toBeInTheDocument();
  });

  it("collapses the properties panel when the toggle is clicked", async () => {
    render(<EditorSidebar />);
    const toggle = screen.getByRole("button");
    fireEvent.click(toggle);
    await waitFor(() => {
      expect(screen.queryByText("Select a node to edit")).not.toBeInTheDocument();
    });
  });

  it("renders the editable Properties form when mode is 'edit' and a node is selected", () => {
    flowState.nodes = [
      { id: "a", type: "regular", title: "Node A", position: { x: 0, y: 0 }, data: {} },
    ];
    selectNode("a");
    setMode("edit");
    render(<EditorSidebar />);
    expect(screen.getByLabelText("Title")).toHaveValue("Node A");
    expect(screen.getByRole("button", { name: "Save" })).toBeInTheDocument();
  });

  it("falls back to the node id when title is missing", () => {
    flowState.nodes = [
      { id: "only-id", type: "regular", title: "", position: { x: 0, y: 0 }, data: {} },
    ];
    selectNode("only-id");
    render(<EditorSidebar />);
    expect(screen.getByText("only-id")).toBeInTheDocument();
  });
});
