import { describe, expect, it, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { ReactFlowProvider } from "@xyflow/react";
import type { ReactNode } from "react";
import { LayoutControls, type LayoutControlsProps } from "../layout-controls";

const wrap = (ui: ReactNode) => render(<ReactFlowProvider>{ui}</ReactFlowProvider>);

const baseProps: LayoutControlsProps = {
  direction: "horizontal",
  onDirectionChange: () => {},
  nodeSpacing: 80,
  onNodeSpacingChange: () => {},
};

describe("LayoutControls", () => {
  it("renders horizontal and vertical buttons with visible text labels", () => {
    wrap(<LayoutControls {...baseProps} />);
    expect(screen.getByLabelText("Horizontal layout")).toBeInTheDocument();
    expect(screen.getByLabelText("Vertical layout")).toBeInTheDocument();
    expect(screen.getByText("Horizontal")).toBeInTheDocument();
    expect(screen.getByText("Vertical")).toBeInTheDocument();
  });

  it("marks the active direction with aria-pressed", () => {
    wrap(<LayoutControls {...baseProps} />);
    expect(screen.getByLabelText("Horizontal layout")).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByLabelText("Vertical layout")).toHaveAttribute("aria-pressed", "false");
  });

  it("flips active state when direction changes", () => {
    const { rerender } = wrap(<LayoutControls {...baseProps} />);
    rerender(
      <ReactFlowProvider>
        <LayoutControls {...baseProps} direction="vertical" />
      </ReactFlowProvider>,
    );
    expect(screen.getByLabelText("Vertical layout")).toHaveAttribute("aria-pressed", "true");
  });

  it("calls onDirectionChange when a button is clicked", () => {
    const onDirectionChange = vi.fn();
    wrap(<LayoutControls {...baseProps} onDirectionChange={onDirectionChange} />);
    fireEvent.click(screen.getByLabelText("Vertical layout"));
    expect(onDirectionChange).toHaveBeenCalledWith("vertical");
  });

  it("disables buttons and slider when `disabled` is set", () => {
    wrap(<LayoutControls {...baseProps} disabled />);
    expect(screen.getByLabelText("Horizontal layout")).toBeDisabled();
    expect(screen.getByLabelText("Vertical layout")).toBeDisabled();
    expect(screen.getByLabelText("Node spacing")).toHaveAttribute("data-disabled");
  });

  it("renders the node-spacing slider with current value", () => {
    wrap(<LayoutControls {...baseProps} nodeSpacing={120} />);
    expect(screen.getByLabelText("Node spacing")).toBeInTheDocument();
    const thumb = screen.getByRole("slider");
    expect(thumb).toHaveAttribute("aria-valuenow", "120");
    expect(thumb).toHaveAttribute("aria-valuemin", "80");
    expect(screen.getByText("120")).toBeInTheDocument();
  });
});
