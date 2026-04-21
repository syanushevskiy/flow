import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { EditorToolbar } from "../editor-toolbar";
import { EditorContext, type EditorContextValue } from "../../providers/editor.provider";
import { resetEditor } from "../../stores/reset-editor";
import { resetFlow, flowState } from "../../stores/flow.store";
import { pushHistory, historyState } from "../../stores/history.store";
import { toolState } from "../../stores/tool.store";

beforeEach(() => {
  resetEditor();
  resetFlow();
  historyState.past = [];
  historyState.future = [];
});

function renderToolbar(
  ctx: EditorContextValue = { receiver: null, lastMessage: null, sendEvent: vi.fn() },
) {
  return render(
    <EditorContext.Provider value={ctx}>
      <EditorToolbar />
    </EditorContext.Provider>,
  );
}

describe("EditorToolbar", () => {
  it("renders select, pan, zoom, fit, and edit controls", () => {
    renderToolbar();
    expect(screen.getByLabelText("Select")).toBeInTheDocument();
    expect(screen.getByLabelText("Pan")).toBeInTheDocument();
    expect(screen.getByLabelText("Undo")).toBeInTheDocument();
    expect(screen.getByLabelText("Redo")).toBeInTheDocument();
    expect(screen.getByLabelText("Zoom in")).toBeInTheDocument();
    expect(screen.getByLabelText("Zoom out")).toBeInTheDocument();
    expect(screen.getByLabelText("Fit view")).toBeInTheDocument();
    expect(screen.getByLabelText("Edit mode")).toBeInTheDocument();
  });

  it("disables undo/redo when history is empty", () => {
    renderToolbar();
    expect(screen.getByLabelText("Undo")).toBeDisabled();
    expect(screen.getByLabelText("Redo")).toBeDisabled();
  });

  it("enables undo after a pushHistory", () => {
    pushHistory({ type: "ADD_NODE", data: {}, timestamp: 1 });
    renderToolbar();
    expect(screen.getByLabelText("Undo")).not.toBeDisabled();
  });

  it("clicking Pan sets the tool to pan", () => {
    renderToolbar();
    fireEvent.click(screen.getByLabelText("Pan"));
    expect(toolState.tool).toBe("pan");
  });

  it("clicking Select sets the tool to select", () => {
    renderToolbar();
    fireEvent.click(screen.getByLabelText("Pan"));
    fireEvent.click(screen.getByLabelText("Select"));
    expect(toolState.tool).toBe("select");
  });

  it("clicking Zoom in increases zoom", () => {
    flowState.viewport = { x: 0, y: 0, zoom: 1 };
    renderToolbar();
    fireEvent.click(screen.getByLabelText("Zoom in"));
    expect(flowState.viewport.zoom).toBeGreaterThan(1);
  });

  it("clicking Zoom out decreases zoom", () => {
    flowState.viewport = { x: 0, y: 0, zoom: 1 };
    renderToolbar();
    fireEvent.click(screen.getByLabelText("Zoom out"));
    expect(flowState.viewport.zoom).toBeLessThan(1);
  });

  it("clicking Undo pops the history past stack", () => {
    pushHistory({ type: "ADD_NODE", data: {}, timestamp: 1 });
    renderToolbar();
    fireEvent.click(screen.getByLabelText("Undo"));
    expect(historyState.past).toHaveLength(0);
    expect(historyState.future).toHaveLength(1);
  });

  it("clicking Redo re-applies an undone entry", async () => {
    pushHistory({ type: "ADD_NODE", data: {}, timestamp: 1 });
    renderToolbar();
    fireEvent.click(screen.getByLabelText("Undo"));
    const redo = await screen.findByLabelText("Redo");
    await new Promise((r) => setTimeout(r, 0));
    fireEvent.click(redo);
    expect(historyState.past).toHaveLength(1);
    expect(historyState.future).toHaveLength(0);
  });

  it("clicking 'Fit view' resets the viewport", () => {
    flowState.viewport = { x: 100, y: 200, zoom: 0.5 };
    renderToolbar();
    fireEvent.click(screen.getByLabelText("Fit view"));
    expect(flowState.viewport).toEqual({ x: 0, y: 0, zoom: 1 });
  });

  it("entering edit mode swaps the layout to Cancel + Save + Add node", async () => {
    renderToolbar();
    fireEvent.click(screen.getByLabelText("Edit mode"));
    expect(await screen.findByLabelText("Add node")).toBeInTheDocument();
    expect(screen.getByLabelText("Cancel")).toBeInTheDocument();
    expect(screen.getByLabelText("Save")).toBeInTheDocument();
  });

  it("Save button emits FLOW_DATA_SAVED through the editor context", async () => {
    const ctx: EditorContextValue = { receiver: null, lastMessage: null, sendEvent: vi.fn() };
    renderToolbar(ctx);
    fireEvent.click(screen.getByLabelText("Edit mode"));
    fireEvent.click(await screen.findByLabelText("Save"));
    expect(ctx.sendEvent).toHaveBeenCalledWith(
      expect.objectContaining({ type: "FLOW_DATA_SAVED" }),
    );
  });

  it("Add node appends a regular node while in edit mode", async () => {
    renderToolbar();
    fireEvent.click(screen.getByLabelText("Edit mode"));
    fireEvent.click(await screen.findByLabelText("Add node"));
    expect(flowState.nodes).toHaveLength(1);
    expect(flowState.nodes[0].type).toBe("regular");
  });

  it("Cancel exits edit mode", async () => {
    renderToolbar();
    fireEvent.click(screen.getByLabelText("Edit mode"));
    fireEvent.click(await screen.findByLabelText("Cancel"));
    expect(await screen.findByLabelText("Edit mode")).toBeInTheDocument();
  });
});
