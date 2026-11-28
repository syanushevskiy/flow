import { afterEach, describe, expect, it, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { ReactFlowProvider } from "@xyflow/react";
import type { ReactNode } from "react";
import { WAVE_SIZE } from "com.db.tws.xsight.flow.core";
import { LayoutControls, type LayoutControlsProps } from "../layout-controls";

const wrap = (ui: ReactNode) => render(<ReactFlowProvider>{ui}</ReactFlowProvider>);

function userPrefersReducedMotion(): void {
  vi.stubGlobal("matchMedia", (query: string) => ({
    matches: query.includes("prefers-reduced-motion"),
    addEventListener: () => {},
    removeEventListener: () => {},
  }));
}

afterEach(() => {
  vi.unstubAllGlobals();
});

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
    // The name is on the thumb — the element a screen reader focuses.
    const thumb = screen.getByRole("slider", { name: "Node spacing" });
    expect(thumb).toHaveAttribute("aria-valuenow", "120");
    expect(thumb).toHaveAttribute("aria-valuemin", "20");
    expect(thumb).toHaveAttribute("aria-valuetext", "120 pixels");
    expect(screen.getByText("120")).toBeInTheDocument();
  });

  it("hides the printed value from assistive tech — the thumb already announces it", () => {
    wrap(<LayoutControls {...baseProps} nodeSpacing={120} />);
    expect(screen.getByText("120")).toHaveAttribute("aria-hidden", "true");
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

  describe("wave-animation toggle", () => {
    it("is hidden when onCometAnimationChange is omitted", () => {
      wrap(<LayoutControls {...baseProps} />);
      expect(screen.queryByLabelText(/(Disable|Enable) wave animation/)).not.toBeInTheDocument();
    });

    it("flips its label based on cometAnimation state", () => {
      const { rerender } = wrap(
        <LayoutControls {...baseProps} cometAnimation={true} onCometAnimationChange={() => {}} />,
      );
      expect(screen.getByLabelText("Disable wave animation")).toBeInTheDocument();
      rerender(
        <ReactFlowProvider>
          <LayoutControls {...baseProps} cometAnimation={false} onCometAnimationChange={() => {}} />
        </ReactFlowProvider>,
      );
      expect(screen.getByLabelText("Enable wave animation")).toBeInTheDocument();
    });

    it("treats the animation as on when no state is given", () => {
      wrap(<LayoutControls {...baseProps} onCometAnimationChange={() => {}} />);
      expect(screen.getByLabelText("Disable wave animation")).toBeInTheDocument();
    });

    it("is marked as paused, and looks it, while a busy canvas holds the animation back", () => {
      const { unmount } = wrap(
        <LayoutControls {...baseProps} cometAnimation={true} onCometAnimationChange={() => {}} />,
      );
      const litClasses = screen.getByLabelText("Disable wave animation").className;
      unmount();

      wrap(
        <LayoutControls
          {...baseProps}
          cometAnimation={true}
          onCometAnimationChange={() => {}}
          animationPaused
        />,
      );
      const toggle = screen.getByLabelText("Disable wave animation");
      expect(toggle).toHaveAttribute("data-animation-paused", "busy");
      // Still "on" for assistive tech — the user's switch has not moved…
      expect(toggle).toHaveAttribute("aria-pressed", "true");
      // …but it no longer looks like the lit, animating toggle.
      expect(toggle.className).not.toBe(litClasses);
    });

    it("is marked as paused for a user whose system asks for reduced motion", () => {
      userPrefersReducedMotion();
      wrap(<LayoutControls {...baseProps} onCometAnimationChange={() => {}} />);
      expect(screen.getByLabelText("Disable wave animation")).toHaveAttribute(
        "data-animation-paused",
        "reduced-motion",
      );
    });

    it("names reduced motion as the reason when a busy canvas would pause it too", () => {
      userPrefersReducedMotion();
      wrap(<LayoutControls {...baseProps} onCometAnimationChange={() => {}} animationPaused />);
      expect(screen.getByLabelText("Disable wave animation")).toHaveAttribute(
        "data-animation-paused",
        "reduced-motion",
      );
    });

    it("is not marked as paused when the user has switched the animation off", () => {
      wrap(
        <LayoutControls
          {...baseProps}
          cometAnimation={false}
          onCometAnimationChange={() => {}}
          animationPaused
        />,
      );
      expect(screen.getByLabelText("Enable wave animation")).not.toHaveAttribute(
        "data-animation-paused",
      );
    });

    it("is not marked as paused while the canvas is animating normally", () => {
      wrap(<LayoutControls {...baseProps} onCometAnimationChange={() => {}} />);
      expect(screen.getByLabelText("Disable wave animation")).not.toHaveAttribute(
        "data-animation-paused",
      );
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
      fireEvent.click(screen.getByLabelText("Disable wave animation"));
      expect(onCometAnimationChange).toHaveBeenCalledWith(false);
    });
  });

  describe("wave-size slider", () => {
    // The name is on the thumb — the element a screen reader focuses.
    const waveSizeThumb = () => screen.getByRole("slider", { name: "Wave size" });

    it("is hidden when onWaveSizeChange is omitted", () => {
      wrap(<LayoutControls {...baseProps} waveSize={1.5} />);
      expect(screen.queryByLabelText("Wave size")).not.toBeInTheDocument();
    });

    it("shows the current size on the slider and as a percentage", () => {
      wrap(<LayoutControls {...baseProps} waveSize={1.2} onWaveSizeChange={() => {}} />);
      expect(waveSizeThumb()).toHaveAttribute("aria-valuenow", "1.2");
      // Announced as a percentage, not as the bare multiplier.
      expect(waveSizeThumb()).toHaveAttribute("aria-valuetext", "120%");
      expect(screen.getByText("120%")).toHaveAttribute("data-slider-readout");
    });

    it("rests in the middle of its track at the default size, reading 100%", () => {
      wrap(<LayoutControls {...baseProps} onWaveSizeChange={() => {}} />);
      const thumb = waveSizeThumb();
      const at = (name: string) => Number(thumb.getAttribute(name));
      // As far from the left end as from the right end.
      expect(at("aria-valuenow") - at("aria-valuemin")).toBeCloseTo(
        at("aria-valuemax") - at("aria-valuenow"),
        9,
      );
      expect(thumb).toHaveAttribute("aria-valuetext", "100%");
      // Radix positions the thumb by percentage of the track.
      expect(thumb.parentElement?.style.left).toContain("50%");
    });

    it("moves in steps of ten percent", () => {
      const onWaveSizeChange = vi.fn();
      wrap(<LayoutControls {...baseProps} waveSize={1} onWaveSizeChange={onWaveSizeChange} />);
      fireEvent.keyDown(waveSizeThumb(), { key: "ArrowRight" });
      expect(onWaveSizeChange).toHaveBeenLastCalledWith(1.1);
    });

    it("spans the supported range in its steps", () => {
      wrap(<LayoutControls {...baseProps} waveSize={1} onWaveSizeChange={() => {}} />);
      expect(waveSizeThumb()).toHaveAttribute("aria-valuemin", String(WAVE_SIZE.min));
      expect(waveSizeThumb()).toHaveAttribute("aria-valuemax", String(WAVE_SIZE.max));
    });

    it("falls back to the default size when none is given", () => {
      wrap(<LayoutControls {...baseProps} onWaveSizeChange={() => {}} />);
      expect(screen.getByText("100%")).toBeInTheDocument();
    });

    it("emits the new size when the slider is moved", () => {
      const onWaveSizeChange = vi.fn();
      wrap(<LayoutControls {...baseProps} waveSize={1} onWaveSizeChange={onWaveSizeChange} />);

      fireEvent.keyDown(waveSizeThumb(), { key: "End" });
      expect(onWaveSizeChange).toHaveBeenLastCalledWith(WAVE_SIZE.max);

      fireEvent.keyDown(waveSizeThumb(), { key: "Home" });
      expect(onWaveSizeChange).toHaveBeenLastCalledWith(WAVE_SIZE.min);
    });

    it("is disabled while the animation is off — there is no wave to size", () => {
      wrap(
        <LayoutControls
          {...baseProps}
          cometAnimation={false}
          onCometAnimationChange={() => {}}
          onWaveSizeChange={() => {}}
        />,
      );
      expect(screen.getByLabelText("Wave size")).toHaveAttribute("data-disabled");
    });

    it("is enabled while the animation is on, or when the canvas has no animation toggle", () => {
      const { unmount } = wrap(
        <LayoutControls
          {...baseProps}
          cometAnimation={true}
          onCometAnimationChange={() => {}}
          onWaveSizeChange={() => {}}
        />,
      );
      expect(screen.getByLabelText("Wave size")).not.toHaveAttribute("data-disabled");
      unmount();

      wrap(<LayoutControls {...baseProps} onWaveSizeChange={() => {}} />);
      expect(screen.getByLabelText("Wave size")).not.toHaveAttribute("data-disabled");
    });

    it("is disabled with the rest of the toolbar while a layout is running", () => {
      wrap(<LayoutControls {...baseProps} onWaveSizeChange={() => {}} disabled />);
      expect(screen.getByLabelText("Wave size")).toHaveAttribute("data-disabled");
    });

    it("is disabled while a busy canvas holds the animation back", () => {
      wrap(<LayoutControls {...baseProps} onWaveSizeChange={() => {}} animationPaused />);
      expect(screen.getByLabelText("Wave size")).toHaveAttribute("data-disabled");
    });

    it("is disabled for a user whose system asks for reduced motion", () => {
      userPrefersReducedMotion();
      wrap(<LayoutControls {...baseProps} onWaveSizeChange={() => {}} />);
      expect(screen.getByLabelText("Wave size")).toHaveAttribute("data-disabled");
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
