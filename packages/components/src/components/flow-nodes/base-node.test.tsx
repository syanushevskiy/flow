import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { ReactFlowProvider } from "@xyflow/react";
import { BaseNode } from "./base-node";

function renderWithProvider(ui: React.ReactElement) {
  return render(<ReactFlowProvider>{ui}</ReactFlowProvider>);
}

describe("BaseNode", () => {
  it("renders title and subtitle centered", () => {
    renderWithProvider(
      <BaseNode title="My Title" subtitle="My Subtitle" />,
    );

    expect(screen.getByText("My Title")).toBeInTheDocument();
    expect(screen.getByText("My Subtitle")).toBeInTheDocument();
  });

  it("renders without title or subtitle", () => {
    const { container } = renderWithProvider(<BaseNode />);

    expect(container.querySelector(".w-\\[240px\\]")).toBeInTheDocument();
  });

  it("renders children in content slot", () => {
    renderWithProvider(
      <BaseNode title="Node">
        <span data-testid="custom-content">Custom</span>
      </BaseNode>,
    );

    expect(screen.getByTestId("custom-content")).toBeInTheDocument();
  });

  it("applies selected ring when selected", () => {
    const { container } = renderWithProvider(
      <BaseNode title="Node" selected />,
    );

    const node = container.firstElementChild as HTMLElement;
    expect(node.className).toContain("ring-2");
    expect(node.className).toContain("ring-primary");
  });

  it("always renders folded corner and close button", () => {
    const { container } = renderWithProvider(<BaseNode title="Node" />);

    expect(screen.getByLabelText("Close node")).toBeInTheDocument();
    expect(container.querySelector("svg")).toBeInTheDocument();
  });

  it("calls onClose when close button is clicked", () => {
    const onClose = vi.fn();
    renderWithProvider(<BaseNode title="Node" onClose={onClose} />);

    fireEvent.click(screen.getByLabelText("Close node"));
    expect(onClose).toHaveBeenCalledOnce();
  });

  it("close button is safe to click without onClose callback", () => {
    renderWithProvider(<BaseNode title="Node" />);

    expect(() => {
      fireEvent.click(screen.getByLabelText("Close node"));
    }).not.toThrow();
  });

  it("always renders Settings button", () => {
    renderWithProvider(<BaseNode title="Node" />);

    expect(screen.getByLabelText("Settings")).toBeInTheDocument();
    expect(screen.getByText("Settings")).toBeInTheDocument();
  });

  it("calls onSettingsClick when Settings button is clicked", () => {
    const onSettingsClick = vi.fn();
    renderWithProvider(
      <BaseNode title="Node" onSettingsClick={onSettingsClick} />,
    );

    fireEvent.click(screen.getByLabelText("Settings"));
    expect(onSettingsClick).toHaveBeenCalledOnce();
  });

  it("Settings button is safe to click without callback", () => {
    renderWithProvider(<BaseNode title="Node" />);

    expect(() => {
      fireEvent.click(screen.getByLabelText("Settings"));
    }).not.toThrow();
  });

  it("always renders Link stage button", () => {
    renderWithProvider(<BaseNode title="Node" />);

    expect(screen.getByLabelText("Link stage")).toBeInTheDocument();
    expect(screen.getByText("Link stage")).toBeInTheDocument();
  });

  it("calls onLinkStageClick when Link stage button is clicked", () => {
    const onLinkStageClick = vi.fn();
    renderWithProvider(
      <BaseNode title="Node" onLinkStageClick={onLinkStageClick} />,
    );

    fireEvent.click(screen.getByLabelText("Link stage"));
    expect(onLinkStageClick).toHaveBeenCalledOnce();
  });

  it("Link stage button is safe to click without callback", () => {
    renderWithProvider(<BaseNode title="Node" />);

    expect(() => {
      fireEvent.click(screen.getByLabelText("Link stage"));
    }).not.toThrow();
  });

  it("applies custom className", () => {
    const { container } = renderWithProvider(
      <BaseNode title="Node" className="border-l-4 border-l-emerald-500" />,
    );

    const node = container.firstElementChild as HTMLElement;
    expect(node.className).toContain("border-l-4");
    expect(node.className).toContain("border-l-emerald-500");
  });

  it("forwards ref to the root element", () => {
    const ref = vi.fn();
    renderWithProvider(<BaseNode ref={ref} title="Node" />);

    expect(ref).toHaveBeenCalledWith(expect.any(HTMLDivElement));
  });
});
