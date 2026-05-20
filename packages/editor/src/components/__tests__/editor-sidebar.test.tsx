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
  it("prompts to select a node when nothing is selected", () => {
    render(<EditorSidebar />);
    expect(screen.getByText("Select a node to view its properties")).toBeInTheDocument();
  });

  it("renders the Properties form (display mode, no Save) when a node is selected in read mode", () => {
    flowState.nodes = [
      { id: "a", type: "regular", title: "Node A", position: { x: 0, y: 0 }, data: {} },
    ];
    selectNode("a");
    render(<EditorSidebar />);
    // Title/Subtitle/Description labels are visible; "Node A" is the value
    // in the Title input.
    expect(screen.getByText("Title")).toBeInTheDocument();
    expect(screen.getByDisplayValue("Node A")).toBeInTheDocument();
    // No Save button in display mode.
    expect(screen.queryByRole("button", { name: "Save" })).not.toBeInTheDocument();
  });

  it("renders the Properties form (edit mode, with Save) when a node is selected in edit mode", () => {
    flowState.nodes = [
      { id: "a", type: "regular", title: "Node A", position: { x: 0, y: 0 }, data: {} },
    ];
    selectNode("a");
    setMode("edit");
    render(<EditorSidebar />);
    expect(screen.getByRole("button", { name: "Save" })).toBeInTheDocument();
  });

  it("collapses the properties panel when the chevron is clicked", async () => {
    render(<EditorSidebar />);
    const toggle = screen.getByRole("button");
    fireEvent.click(toggle);
    await waitFor(() => {
      expect(screen.queryByText("Select a node to view its properties")).not.toBeInTheDocument();
    });
  });
});
