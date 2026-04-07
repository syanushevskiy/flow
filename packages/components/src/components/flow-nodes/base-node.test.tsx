import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { ReactFlowProvider } from "@xyflow/react";
import { BaseNode } from "./base-node";
import { NodeActionContext, type NodeActionCallbacks } from "./node-action-context";

function renderWithProvider(ui: React.ReactElement, callbacks: NodeActionCallbacks = {}) {
  return render(
    <ReactFlowProvider>
      <NodeActionContext.Provider value={callbacks}>{ui}</NodeActionContext.Provider>
    </ReactFlowProvider>,
  );
}

describe("BaseNode", () => {
  it("renders title and subtitle centered", () => {
    renderWithProvider(<BaseNode nodeId="n1" title="My Title" subtitle="My Subtitle" />);

    expect(screen.getByText("My Title")).toBeInTheDocument();
    expect(screen.getByText("My Subtitle")).toBeInTheDocument();
  });

  it("renders without title or subtitle", () => {
    const { container } = renderWithProvider(<BaseNode nodeId="n1" />);

    expect(container.querySelector(".w-\\[240px\\]")).toBeInTheDocument();
  });

  it("renders children in content slot", () => {
    renderWithProvider(
      <BaseNode nodeId="n1" title="Node">
        <span data-testid="custom-content">Custom</span>
      </BaseNode>,
    );

    expect(screen.getByTestId("custom-content")).toBeInTheDocument();
  });

  it("applies selected ring when selected", () => {
    const { container } = renderWithProvider(<BaseNode nodeId="n1" title="Node" selected />);

    const node = container.firstElementChild as HTMLElement;
    expect(node.className).toContain("ring-2");
    expect(node.className).toContain("ring-primary");
  });

  it("always renders folded corner and close button", () => {
    const { container } = renderWithProvider(<BaseNode nodeId="n1" title="Node" />);

    expect(screen.getByLabelText("Close node")).toBeInTheDocument();
    expect(container.querySelector("svg")).toBeInTheDocument();
  });

  it("calls onClose with nodeId when close button is clicked", () => {
    const onClose = vi.fn();
    renderWithProvider(<BaseNode nodeId="n1" title="Node" />, { onClose });

    fireEvent.click(screen.getByLabelText("Close node"));
    expect(onClose).toHaveBeenCalledWith("n1");
  });

  it("close button is safe to click without onClose callback", () => {
    renderWithProvider(<BaseNode nodeId="n1" title="Node" />);

    expect(() => {
      fireEvent.click(screen.getByLabelText("Close node"));
    }).not.toThrow();
  });

  it("always renders Settings button", () => {
    renderWithProvider(<BaseNode nodeId="n1" title="Node" />);

    expect(screen.getByLabelText("Settings")).toBeInTheDocument();
    expect(screen.getByText("Settings")).toBeInTheDocument();
  });

  it("calls onSettingsClick with nodeId when Settings button is clicked", () => {
    const onSettingsClick = vi.fn();
    renderWithProvider(<BaseNode nodeId="n1" title="Node" />, { onSettingsClick });

    fireEvent.click(screen.getByLabelText("Settings"));
    expect(onSettingsClick).toHaveBeenCalledWith("n1");
  });

  it("Settings button is safe to click without callback", () => {
    renderWithProvider(<BaseNode nodeId="n1" title="Node" />);

    expect(() => {
      fireEvent.click(screen.getByLabelText("Settings"));
    }).not.toThrow();
  });

  it("always renders Link stage button", () => {
    renderWithProvider(<BaseNode nodeId="n1" title="Node" />);

    expect(screen.getByLabelText("Link stage")).toBeInTheDocument();
    expect(screen.getByText("Link stage")).toBeInTheDocument();
  });

  it("calls onLinkStageClick with nodeId when Link stage button is clicked", () => {
    const onLinkStageClick = vi.fn();
    renderWithProvider(<BaseNode nodeId="n1" title="Node" />, { onLinkStageClick });

    fireEvent.click(screen.getByLabelText("Link stage"));
    expect(onLinkStageClick).toHaveBeenCalledWith("n1");
  });

  it("Link stage button is safe to click without callback", () => {
    renderWithProvider(<BaseNode nodeId="n1" title="Node" />);

    expect(() => {
      fireEvent.click(screen.getByLabelText("Link stage"));
    }).not.toThrow();
  });

  it("applies custom className", () => {
    const { container } = renderWithProvider(
      <BaseNode nodeId="n1" title="Node" className="border-l-4 border-l-emerald-500" />,
    );

    const node = container.firstElementChild as HTMLElement;
    expect(node.className).toContain("border-l-4");
    expect(node.className).toContain("border-l-emerald-500");
  });

  it("forwards ref to the root element", () => {
    const ref = vi.fn();
    renderWithProvider(<BaseNode ref={ref} nodeId="n1" title="Node" />);

    expect(ref).toHaveBeenCalledWith(expect.any(HTMLDivElement));
  });
});
