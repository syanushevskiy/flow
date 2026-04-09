import { describe, it, expect, vi } from "vitest";
import { render } from "@testing-library/react";
import { ReactFlowProvider } from "@xyflow/react";
import { NodePrimitive } from "./node-primitive";

function renderWithProvider(ui: React.ReactElement) {
  return render(<ReactFlowProvider>{ui}</ReactFlowProvider>);
}

describe("NodePrimitive", () => {
  it("renders children directly", () => {
    const { getByTestId } = renderWithProvider(
      <NodePrimitive nodeId="n1">
        <span data-testid="child">Hello</span>
      </NodePrimitive>,
    );

    expect(getByTestId("child")).toBeInTheDocument();
  });

  it("applies selected ring styling", () => {
    const { container } = renderWithProvider(<NodePrimitive nodeId="n1" selected />);

    const node = container.firstElementChild as HTMLElement;
    expect(node.className).toContain("ring-2");
    expect(node.className).toContain("ring-primary");
  });

  it("applies variant classes", () => {
    const { container } = renderWithProvider(<NodePrimitive nodeId="n1" variant="initiation" />);

    const node = container.firstElementChild as HTMLElement;
    expect(node.className).toContain("border-l-4");
    expect(node.className).toContain("border-l-node-initiation");
  });

  it("applies custom className", () => {
    const { container } = renderWithProvider(
      <NodePrimitive nodeId="n1" className="custom-class" />,
    );

    const node = container.firstElementChild as HTMLElement;
    expect(node.className).toContain("custom-class");
  });

  it("passes through style prop", () => {
    const { container } = renderWithProvider(
      <NodePrimitive nodeId="n1" style={{ overflow: "visible" }} />,
    );

    const node = container.firstElementChild as HTMLElement;
    expect(node.style.overflow).toBe("visible");
  });

  it("forwards ref to the root element", () => {
    const ref = vi.fn();
    renderWithProvider(<NodePrimitive ref={ref} nodeId="n1" />);

    expect(ref).toHaveBeenCalledWith(expect.any(HTMLDivElement));
  });

  it("does not render fold, title, actions, or status tag", () => {
    const { container, queryByLabelText, queryByText } = renderWithProvider(
      <NodePrimitive nodeId="n1" />,
    );

    expect(queryByLabelText("Close node")).not.toBeInTheDocument();
    expect(queryByText("Settings")).not.toBeInTheDocument();
    expect(queryByText("Link stage")).not.toBeInTheDocument();
    // No SVG fold corner
    expect(container.querySelector("svg")).not.toBeInTheDocument();
  });

  it("sets data-selected when selected", () => {
    const { container } = renderWithProvider(<NodePrimitive nodeId="n1" selected />);

    const node = container.firstElementChild as HTMLElement;
    expect(node).toHaveAttribute("data-selected", "true");
  });

  it("does not set data-selected when not selected", () => {
    const { container } = renderWithProvider(<NodePrimitive nodeId="n1" />);

    const node = container.firstElementChild as HTMLElement;
    expect(node).not.toHaveAttribute("data-selected");
  });

  it("sets data-variant", () => {
    const { container } = renderWithProvider(<NodePrimitive nodeId="n1" variant="initiation" />);

    const node = container.firstElementChild as HTMLElement;
    expect(node).toHaveAttribute("data-variant", "initiation");
  });

  it("passes through arbitrary HTML attributes", () => {
    const { container } = renderWithProvider(
      <NodePrimitive nodeId="n1" data-testid="my-node" aria-label="Custom node" role="listitem" />,
    );

    const node = container.firstElementChild as HTMLElement;
    expect(node).toHaveAttribute("data-testid", "my-node");
    expect(node).toHaveAttribute("aria-label", "Custom node");
    expect(node).toHaveAttribute("role", "listitem");
  });
});
