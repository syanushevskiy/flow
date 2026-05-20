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

  describe("ring-type dropdown", () => {
    it("is hidden when onRingTypeChange is omitted", () => {
      wrap(<LayoutControls {...baseProps} />);
      expect(screen.queryByLabelText("Ring type")).not.toBeInTheDocument();
    });

    it("renders Outer / Inset options only — global control, no per-node default", () => {
      wrap(<LayoutControls {...baseProps} ringType="outer" onRingTypeChange={() => {}} />);
      const select = screen.getByLabelText("Ring type") as HTMLSelectElement;
      expect([...select.options].map((o) => o.value)).toEqual(["outer", "inset"]);
    });

    it("falls back to Outer when ringType is null/undefined in the store", () => {
      wrap(<LayoutControls {...baseProps} ringType={null} onRingTypeChange={() => {}} />);
      const select = screen.getByLabelText("Ring type") as HTMLSelectElement;
      expect(select.value).toBe("outer");
    });

    it("emits the picked RingType on change", () => {
      const onRingTypeChange = vi.fn();
      wrap(<LayoutControls {...baseProps} ringType="outer" onRingTypeChange={onRingTypeChange} />);
      fireEvent.change(screen.getByLabelText("Ring type"), { target: { value: "inset" } });
      expect(onRingTypeChange).toHaveBeenCalledWith("inset");
    });
  });

  describe("dark-mode toggle", () => {
    it("is hidden when onDarkModeChange is omitted", () => {
      wrap(<LayoutControls {...baseProps} />);
      expect(screen.queryByLabelText(/Switch to (dark|light) mode/)).not.toBeInTheDocument();
    });

    it("flips its label based on current darkMode", () => {
      const { rerender } = wrap(
        <LayoutControls {...baseProps} darkMode={false} onDarkModeChange={() => {}} />,
      );
      expect(screen.getByLabelText("Switch to dark mode")).toBeInTheDocument();
      rerender(
        <ReactFlowProvider>
          <LayoutControls {...baseProps} darkMode={true} onDarkModeChange={() => {}} />
        </ReactFlowProvider>,
      );
      expect(screen.getByLabelText("Switch to light mode")).toBeInTheDocument();
    });

    it("emits the inverted darkMode on click", () => {
      const onDarkModeChange = vi.fn();
      wrap(<LayoutControls {...baseProps} darkMode={false} onDarkModeChange={onDarkModeChange} />);
      fireEvent.click(screen.getByLabelText("Switch to dark mode"));
      expect(onDarkModeChange).toHaveBeenCalledWith(true);
    });
  });

  describe("edge-routing dropdown", () => {
    it("is hidden when edgeRouting prop is omitted", () => {
      wrap(<LayoutControls {...baseProps} />);
      expect(screen.queryByLabelText("Edge routing")).not.toBeInTheDocument();
    });

    it("renders Orthogonal/Polyline/Splines options when edgeRouting is set", () => {
      wrap(
        <LayoutControls {...baseProps} edgeRouting="ORTHOGONAL" onEdgeRoutingChange={() => {}} />,
      );
      const select = screen.getByLabelText("Edge routing") as HTMLSelectElement;
      expect(select.value).toBe("ORTHOGONAL");
      expect(select.options).toHaveLength(3);
      expect([...select.options].map((o) => o.value)).toEqual([
        "ORTHOGONAL",
        "POLYLINE",
        "SPLINES",
      ]);
    });

    it("calls onEdgeRoutingChange when a different option is picked", () => {
      const onEdgeRoutingChange = vi.fn();
      wrap(
        <LayoutControls
          {...baseProps}
          edgeRouting="ORTHOGONAL"
          onEdgeRoutingChange={onEdgeRoutingChange}
        />,
      );
      fireEvent.change(screen.getByLabelText("Edge routing"), {
        target: { value: "SPLINES" },
      });
      expect(onEdgeRoutingChange).toHaveBeenCalledWith("SPLINES");
    });

    it("disables the dropdown when `disabled` is set", () => {
      wrap(
        <LayoutControls
          {...baseProps}
          edgeRouting="ORTHOGONAL"
          onEdgeRoutingChange={() => {}}
          disabled
        />,
      );
      expect(screen.getByLabelText("Edge routing")).toBeDisabled();
    });
  });
});
