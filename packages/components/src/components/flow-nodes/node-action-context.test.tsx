import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { ReactFlowProvider, type NodeProps } from "@xyflow/react";
import { NodeActionContext, type NodeActionCallbacks } from "./node-action-context";
import { RegularNode } from "./regular-node";

function renderNode(
  callbacks: NodeActionCallbacks,
  nodeProps?: Partial<{ id: string; data: Record<string, unknown>; selected: boolean }>,
) {
  const props = {
    id: "node-1",
    data: { title: "Test Node", type: "regular" },
    selected: false,
    type: "regular",
    ...nodeProps,
    // Required by NodeProps but not used in our rendering
    zIndex: 0,
    isConnectable: true,
    positionAbsoluteX: 0,
    positionAbsoluteY: 0,
    dragging: false,
    dragHandle: undefined,
    parentId: undefined,
    deletable: true,
    selectable: true,
    sourcePosition: undefined,
    targetPosition: undefined,
    width: 240,
    height: 100,
    measured: { width: 240, height: 100 },
  };

  return render(
    <ReactFlowProvider>
      <NodeActionContext.Provider value={callbacks}>
        <RegularNode {...(props as unknown as NodeProps)} />
      </NodeActionContext.Provider>
    </ReactFlowProvider>,
  );
}

describe("NodeActionContext", () => {
  it("renders Settings and Link stage buttons when in edit mode", () => {
    renderNode({
      mode: "edit",
      onSettingsClick: vi.fn(),
      onLinkStageClick: vi.fn(),
      onClose: vi.fn(),
    });

    expect(screen.getByLabelText("Settings")).toBeInTheDocument();
    expect(screen.getByLabelText("Link stage")).toBeInTheDocument();
    expect(screen.getByLabelText("Close node")).toBeInTheDocument();
  });

  it("renders edit-mode buttons even when no callbacks are provided", () => {
    renderNode({ mode: "edit" });

    expect(screen.getByLabelText("Settings")).toBeInTheDocument();
    expect(screen.getByLabelText("Link stage")).toBeInTheDocument();
    expect(screen.getByLabelText("Close node")).toBeInTheDocument();
  });

  it("buttons are safe to click without callbacks", () => {
    renderNode({ mode: "edit" });

    expect(() => {
      fireEvent.click(screen.getByLabelText("Settings"));
      fireEvent.click(screen.getByLabelText("Link stage"));
      fireEvent.click(screen.getByLabelText("Close node"));
    }).not.toThrow();
  });

  it("calls onSettingsClick with node id when Settings is clicked", () => {
    const onSettingsClick = vi.fn();
    renderNode({ mode: "edit", onSettingsClick }, { id: "node-42" });

    fireEvent.click(screen.getByLabelText("Settings"));
    expect(onSettingsClick).toHaveBeenCalledWith("node-42");
  });

  it("calls onLinkStageClick with node id when Link stage is clicked", () => {
    const onLinkStageClick = vi.fn();
    renderNode({ mode: "edit", onLinkStageClick }, { id: "node-99" });

    fireEvent.click(screen.getByLabelText("Link stage"));
    expect(onLinkStageClick).toHaveBeenCalledWith("node-99");
  });

  it("calls onClose with node id when close button is clicked (edit mode — the only mode with a cross)", () => {
    const onClose = vi.fn();
    renderNode({ mode: "edit", onClose }, { id: "node-7" });

    fireEvent.click(screen.getByLabelText("Close node"));
    expect(onClose).toHaveBeenCalledWith("node-7");
  });

  it("renders node title and subTitle from data", () => {
    renderNode(
      { onSettingsClick: vi.fn() },
      { data: { title: "My Node", subTitle: "custom sub" } },
    );

    expect(screen.getByText("My Node")).toBeInTheDocument();
    expect(screen.getByText("custom sub")).toBeInTheDocument();
  });
});
