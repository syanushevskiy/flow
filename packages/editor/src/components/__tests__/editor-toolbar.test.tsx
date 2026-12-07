import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { EditorToolbar } from "../editor-toolbar";
import { EditorContext, type EditorContextValue } from "../../providers/editor.provider";
import { resetEditor } from "../../stores/reset-editor";
import { resetFlow, flowState } from "../../stores/flow.store";
import { historyState } from "../../stores/history.store";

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
  it("renders only Discard changes + Edit mode in display mode", () => {
    renderToolbar();
    expect(screen.getByLabelText("Discard changes")).toBeInTheDocument();
    expect(screen.getByLabelText("Edit mode")).toBeInTheDocument();
    // Tool/zoom/history buttons were intentionally removed from the toolbar —
    // zoom + fit live in the canvas's navigation bar (CanvasNavigation,
    // bottom-left); pan/select/undo/redo are out.
    expect(screen.queryByLabelText("Select")).toBeNull();
    expect(screen.queryByLabelText("Pan")).toBeNull();
    expect(screen.queryByLabelText("Undo")).toBeNull();
    expect(screen.queryByLabelText("Redo")).toBeNull();
    expect(screen.queryByLabelText("Zoom in")).toBeNull();
    expect(screen.queryByLabelText("Zoom out")).toBeNull();
    expect(screen.queryByLabelText("Fit view")).toBeNull();
  });

  it("entering edit mode swaps the layout to Add node + Cancel + Save", async () => {
    renderToolbar();
    fireEvent.click(screen.getByLabelText("Edit mode"));
    expect(await screen.findByLabelText("Add node")).toBeInTheDocument();
    expect(screen.getByLabelText("Cancel")).toBeInTheDocument();
    expect(screen.getByLabelText("Save")).toBeInTheDocument();
  });

  it("Discard changes remains visible in edit mode", async () => {
    renderToolbar();
    fireEvent.click(screen.getByLabelText("Edit mode"));
    expect(await screen.findByLabelText("Discard changes")).toBeInTheDocument();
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
