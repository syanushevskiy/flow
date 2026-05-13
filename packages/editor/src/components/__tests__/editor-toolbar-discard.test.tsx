import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import type { FlowData, FixedLayoutNode } from "com.db.tws.xsight.flow.api";
import { EditorToolbar } from "../editor-toolbar";
import { EditorContext, type EditorContextValue } from "../../providers/editor.provider";
import { resetEditor } from "../../stores/reset-editor";
import { resetFlow, flowState, setFlowData, addNode } from "../../stores/flow.store";
import { setMode } from "../../stores/tool.store";

beforeEach(() => {
  resetEditor();
  resetFlow();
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

const seed: FlowData = {
  kind: "layout",
  nodes: [{ id: "a", type: "regular", title: "A", position: { x: 0, y: 0 }, data: { title: "A" } }],
  edges: [],
};

function makeDirty() {
  addNode({
    id: "b",
    type: "regular",
    title: "B",
    position: { x: 100, y: 0 },
    data: {},
  } as FixedLayoutNode);
}

describe("EditorToolbar — Discard changes", () => {
  it("renders the Discard button in display (read) mode", () => {
    renderToolbar();
    expect(screen.getByLabelText("Discard changes")).toBeInTheDocument();
  });

  it("renders the Discard button in edit mode too", () => {
    setMode("edit");
    renderToolbar();
    expect(screen.getByLabelText("Discard changes")).toBeInTheDocument();
  });

  it("is disabled when state matches pristine", () => {
    setFlowData(seed);
    renderToolbar();
    expect(screen.getByLabelText("Discard changes")).toBeDisabled();
  });

  it("is enabled when state has diverged from pristine", () => {
    setFlowData(seed);
    makeDirty();
    renderToolbar();
    expect(screen.getByLabelText("Discard changes")).not.toBeDisabled();
  });

  it("opens a confirmation dialog with explicit destructive language", () => {
    setFlowData(seed);
    makeDirty();
    renderToolbar();
    fireEvent.click(screen.getByLabelText("Discard changes"));
    expect(screen.getByText("Discard all changes?")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Keep editing" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Discard changes" })).toBeInTheDocument();
  });

  it("'Keep editing' closes the dialog without changing state", async () => {
    setFlowData(seed);
    makeDirty();
    renderToolbar();
    fireEvent.click(screen.getByLabelText("Discard changes"));
    fireEvent.click(screen.getByRole("button", { name: "Keep editing" }));
    await waitFor(() => expect(screen.queryByText("Discard all changes?")).not.toBeInTheDocument());
    expect(flowState.nodes).toHaveLength(2);
  });

  it("'Discard changes' restores pristine in display mode", async () => {
    setFlowData(seed);
    makeDirty();
    renderToolbar();
    fireEvent.click(screen.getByLabelText("Discard changes"));
    fireEvent.click(screen.getByRole("button", { name: "Discard changes" }));
    await waitFor(() => expect(flowState.nodes).toHaveLength(1));
    expect(flowState.nodes[0].id).toBe("a");
  });

  it("'Discard changes' also restores pristine in edit mode", async () => {
    setFlowData(seed);
    makeDirty();
    setMode("edit");
    renderToolbar();
    fireEvent.click(screen.getByLabelText("Discard changes"));
    fireEvent.click(screen.getByRole("button", { name: "Discard changes" }));
    await waitFor(() => expect(flowState.nodes).toHaveLength(1));
  });

  it("disables again after a successful discard (state is now clean)", async () => {
    setFlowData(seed);
    makeDirty();
    renderToolbar();
    fireEvent.click(screen.getByLabelText("Discard changes"));
    fireEvent.click(screen.getByRole("button", { name: "Discard changes" }));
    await waitFor(() => expect(screen.getByLabelText("Discard changes")).toBeDisabled());
  });

  it("shows the dirty-indicator dot only when dirty", () => {
    setFlowData(seed);
    const { queryByTestId, rerender } = renderToolbar();
    expect(queryByTestId("discard-dirty-dot")).toBeNull();
    makeDirty();
    rerender(
      <EditorContext.Provider value={{ receiver: null, lastMessage: null, sendEvent: vi.fn() }}>
        <EditorToolbar />
      </EditorContext.Provider>,
    );
    expect(queryByTestId("discard-dirty-dot")).toBeInTheDocument();
  });

  it("does NOT show the edit-mode warning in display mode", () => {
    setFlowData(seed);
    makeDirty();
    renderToolbar();
    fireEvent.click(screen.getByLabelText("Discard changes"));
    expect(screen.queryByTestId("discard-edit-mode-warning")).toBeNull();
  });

  it("shows the edit-mode warning when dirty AND in edit mode", () => {
    setFlowData(seed);
    makeDirty();
    setMode("edit");
    renderToolbar();
    fireEvent.click(screen.getByLabelText("Discard changes"));
    expect(screen.getByTestId("discard-edit-mode-warning")).toBeInTheDocument();
  });
});
