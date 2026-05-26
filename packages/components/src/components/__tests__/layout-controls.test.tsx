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
  it("renders horizontal and vertical icon buttons addressable by aria-label", () => {
    // Direction toggles are icon-only — the aria-label carries the
    // semantic name (and is what e2e selectors target). Visible text
    // was dropped to keep the LayoutControls panel narrow enough that
    // it doesn't overlap canvas content.
    wrap(<LayoutControls {...baseProps} />);
    expect(screen.getByLabelText("Horizontal layout")).toBeInTheDocument();
    expect(screen.getByLabelText("Vertical layout")).toBeInTheDocument();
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

  describe("comet-animation toggle", () => {
    it("is hidden when onCometAnimationChange is omitted", () => {
      wrap(<LayoutControls {...baseProps} />);
      expect(screen.queryByLabelText(/Disable|Enable comet animation/)).not.toBeInTheDocument();
    });

    it("flips its label based on cometAnimation state", () => {
      const { rerender } = wrap(
        <LayoutControls {...baseProps} cometAnimation={true} onCometAnimationChange={() => {}} />,
      );
      expect(screen.getByLabelText("Disable comet animation")).toBeInTheDocument();
      rerender(
        <ReactFlowProvider>
          <LayoutControls {...baseProps} cometAnimation={false} onCometAnimationChange={() => {}} />
        </ReactFlowProvider>,
      );
      expect(screen.getByLabelText("Enable comet animation")).toBeInTheDocument();
    });

    it("emits the inverted state on click", () => {
      const onCometAnimationChange = vi.fn();
      wrap(
        <LayoutControls
          {...baseProps}
          cometAnimation={true}
          onCometAnimationChange={onCometAnimationChange}
        />,
      );
      fireEvent.click(screen.getByLabelText("Disable comet animation"));
      expect(onCometAnimationChange).toHaveBeenCalledWith(false);
    });
  });

  describe("edge-routing cycle button", () => {
    it("is hidden when edgeRouting prop is omitted", () => {
      wrap(<LayoutControls {...baseProps} />);
      expect(screen.queryByLabelText("Edge routing")).not.toBeInTheDocument();
    });

    it("exposes the current selection on aria-valuetext", () => {
      wrap(
        <LayoutControls {...baseProps} edgeRouting="ORTHOGONAL" onEdgeRoutingChange={() => {}} />,
      );
      const button = screen.getByLabelText("Edge routing");
      expect(button).toHaveAttribute("aria-valuetext", "Orthogonal");
    });

    it("cycles ORTHOGONAL → POLYLINE → SPLINES → ORTHOGONAL on click", () => {
      const onEdgeRoutingChange = vi.fn();
      const { rerender } = wrap(
        <LayoutControls
          {...baseProps}
          edgeRouting="ORTHOGONAL"
          onEdgeRoutingChange={onEdgeRoutingChange}
        />,
      );
      fireEvent.click(screen.getByLabelText("Edge routing"));
      expect(onEdgeRoutingChange).toHaveBeenLastCalledWith("POLYLINE");

      rerender(
        <ReactFlowProvider>
          <LayoutControls
            {...baseProps}
            edgeRouting="POLYLINE"
            onEdgeRoutingChange={onEdgeRoutingChange}
          />
        </ReactFlowProvider>,
      );
      fireEvent.click(screen.getByLabelText("Edge routing"));
      expect(onEdgeRoutingChange).toHaveBeenLastCalledWith("SPLINES");

      rerender(
        <ReactFlowProvider>
          <LayoutControls
            {...baseProps}
            edgeRouting="SPLINES"
            onEdgeRoutingChange={onEdgeRoutingChange}
          />
        </ReactFlowProvider>,
      );
      fireEvent.click(screen.getByLabelText("Edge routing"));
      expect(onEdgeRoutingChange).toHaveBeenLastCalledWith("ORTHOGONAL");
    });

    it("disables the button when `disabled` is set", () => {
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
