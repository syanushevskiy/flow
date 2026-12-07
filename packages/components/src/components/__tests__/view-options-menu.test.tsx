import { afterEach, describe, expect, it, vi } from "vitest";
import { render, screen, fireEvent, within } from "@testing-library/react";
import { WAVE_SIZE } from "com.db.tws.xsight.flow.core";
import { ViewOptionsMenu, type ViewOptionsMenuProps } from "../view-options-menu";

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

const baseProps: ViewOptionsMenuProps = {
  direction: "horizontal",
  onDirectionChange: () => {},
  nodeSpacing: 80,
  onNodeSpacingChange: () => {},
};

const trigger = () => screen.getByRole("button", { name: "View options" });
const menu = () => screen.getByRole("dialog", { name: "View options" });

/** Renders the menu and opens it — where every setting lives. */
function renderOpen(props: Partial<ViewOptionsMenuProps> = {}) {
  const view = render(<ViewOptionsMenu {...baseProps} {...props} />);
  fireEvent.click(trigger());
  return {
    ...view,
    rerenderWith: (next: Partial<ViewOptionsMenuProps>) =>
      view.rerender(<ViewOptionsMenu {...baseProps} {...next} />),
  };
}

describe("ViewOptionsMenu", () => {
  describe("the menu", () => {
    it("starts closed: a single View button, no settings on the canvas", () => {
      render(<ViewOptionsMenu {...baseProps} />);
      expect(trigger()).toHaveTextContent("View");
      expect(trigger()).toHaveAttribute("aria-expanded", "false");
      expect(trigger()).toHaveAttribute("aria-haspopup", "dialog");
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
      expect(screen.queryByLabelText("Vertical layout")).not.toBeInTheDocument();
    });

    it("opens a labelled popover of settings, and moves focus onto it", () => {
      renderOpen();
      expect(trigger()).toHaveAttribute("aria-expanded", "true");
      expect(trigger()).toHaveAttribute("aria-controls", menu().id);
      expect(menu()).toHaveFocus();
      expect(within(menu()).getByRole("heading", { name: "Layout" })).toBeInTheDocument();
      expect(within(menu()).getByText("Direction")).toBeInTheDocument();
      expect(within(menu()).getByText("Node spacing")).toBeInTheDocument();
    });

    it("closes when the View button is pressed again", () => {
      renderOpen();
      fireEvent.click(trigger());
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
      expect(trigger()).toHaveAttribute("aria-expanded", "false");
    });

    it("closes on Escape, hands focus back to the View button and consumes the key", () => {
      renderOpen();
      const escape = new KeyboardEvent("keydown", {
        key: "Escape",
        bubbles: true,
        cancelable: true,
      });
      fireEvent(menu(), escape);
      expect(escape.defaultPrevented).toBe(true);
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
      expect(trigger()).toHaveFocus();
    });

    it("closes on a press outside it, but not on a press inside it", () => {
      render(
        <>
          <ViewOptionsMenu {...baseProps} />
          <button type="button">Elsewhere</button>
        </>,
      );
      fireEvent.click(trigger());
      fireEvent.pointerDown(screen.getByLabelText("Vertical layout"));
      expect(menu()).toBeInTheDocument();
      fireEvent.pointerDown(screen.getByRole("button", { name: "Elsewhere" }));
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    });

    it("stays open while settings are changed", () => {
      renderOpen();
      fireEvent.click(screen.getByLabelText("Vertical layout"));
      expect(menu()).toBeInTheDocument();
    });

    it("marks its wrapper while open, so the canvas panel can rise above overlays", () => {
      const { container } = render(<ViewOptionsMenu {...baseProps} />);
      const wrapper = container.firstElementChild!;
      expect(wrapper).not.toHaveAttribute("data-view-menu-open");
      fireEvent.click(trigger());
      expect(wrapper).toHaveAttribute("data-view-menu-open", "true");
    });

    it("leaves out sections the host did not wire", () => {
      renderOpen();
      expect(screen.queryByRole("heading", { name: "Appearance" })).not.toBeInTheDocument();
      expect(screen.queryByRole("heading", { name: "Animation" })).not.toBeInTheDocument();
    });

    it("groups every wired setting under Layout, Appearance and Animation", () => {
      renderOpen({
        edgeRouting: "ORTHOGONAL",
        onEdgeRoutingChange: () => {},
        onDarkModeChange: () => {},
        onRingTypeChange: () => {},
        onCometAnimationChange: () => {},
        onWaveSizeChange: () => {},
      });
      const headings = within(menu())
        .getAllByRole("heading")
        .map((h) => h.textContent);
      expect(headings).toEqual(["Layout", "Appearance", "Animation"]);
      for (const label of [
        "Direction",
        "Node spacing",
        "Edge routing",
        "Theme",
        "Status rings",
        "Wave animation",
        "Wave size",
      ]) {
        expect(within(menu()).getByText(label, { selector: "span" })).toBeInTheDocument();
      }
    });

    it("keeps the View button usable while a layout runs — only the settings are disabled", () => {
      renderOpen({ disabled: true });
      expect(trigger()).toBeEnabled();
      expect(screen.getByLabelText("Horizontal layout")).toBeDisabled();
    });
  });

  describe("direction", () => {
    it("shows both directions with their names, the current one pressed", () => {
      renderOpen();
      const horizontal = screen.getByRole("button", { name: "Horizontal layout" });
      const vertical = screen.getByRole("button", { name: "Vertical layout" });
      expect(horizontal).toHaveTextContent("Horizontal");
      expect(vertical).toHaveTextContent("Vertical");
      expect(horizontal).toHaveAttribute("aria-pressed", "true");
      expect(vertical).toHaveAttribute("aria-pressed", "false");
    });

    it("follows a direction change", () => {
      const { rerenderWith } = renderOpen();
      rerenderWith({ direction: "vertical" });
      expect(screen.getByLabelText("Vertical layout")).toHaveAttribute("aria-pressed", "true");
    });

    it("reports a newly picked direction, and nothing for the current one", () => {
      const onDirectionChange = vi.fn();
      renderOpen({ onDirectionChange });
      fireEvent.click(screen.getByLabelText("Horizontal layout"));
      expect(onDirectionChange).not.toHaveBeenCalled();
      fireEvent.click(screen.getByLabelText("Vertical layout"));
      expect(onDirectionChange).toHaveBeenCalledWith("vertical");
    });

    it("is disabled, with the spacing slider, while a layout runs", () => {
      renderOpen({ disabled: true });
      expect(screen.getByLabelText("Horizontal layout")).toBeDisabled();
      expect(screen.getByLabelText("Vertical layout")).toBeDisabled();
      expect(screen.getByLabelText("Node spacing")).toHaveAttribute("data-disabled");
    });
  });

  describe("node spacing", () => {
    it("shows the current spacing on the slider and in pixels beside it", () => {
      renderOpen({ nodeSpacing: 120 });
      // The name is on the thumb — the element a screen reader focuses.
      const thumb = screen.getByRole("slider", { name: "Node spacing" });
      expect(thumb).toHaveAttribute("aria-valuenow", "120");
      expect(thumb).toHaveAttribute("aria-valuemin", "20");
      expect(thumb).toHaveAttribute("aria-valuetext", "120 pixels");
      expect(screen.getByText("120 px")).toBeInTheDocument();
    });

    it("hides the printed value from assistive tech — the thumb already announces it", () => {
      renderOpen({ nodeSpacing: 120 });
      expect(screen.getByText("120 px")).toHaveAttribute("aria-hidden", "true");
    });
  });

  describe("edge routing", () => {
    it("is hidden when the host does not wire it", () => {
      renderOpen();
      expect(screen.queryByRole("group", { name: "Edge routing" })).not.toBeInTheDocument();
    });

    it("shows all three strategies at once, the current one pressed", () => {
      renderOpen({ edgeRouting: "ORTHOGONAL", onEdgeRoutingChange: () => {} });
      const group = screen.getByRole("group", { name: "Edge routing" });
      const options = within(group).getAllByRole("button");
      expect(options.map((o) => o.textContent)).toEqual(["Orthogonal", "Polyline", "Splines"]);
      expect(within(group).getByRole("button", { pressed: true })).toHaveTextContent("Orthogonal");
    });

    it("reports the picked strategy", () => {
      const onEdgeRoutingChange = vi.fn();
      renderOpen({ edgeRouting: "ORTHOGONAL", onEdgeRoutingChange });
      fireEvent.click(screen.getByRole("button", { name: "Splines" }));
      expect(onEdgeRoutingChange).toHaveBeenCalledWith("SPLINES");
    });

    it("is disabled while a layout runs", () => {
      renderOpen({ edgeRouting: "ORTHOGONAL", onEdgeRoutingChange: () => {}, disabled: true });
      expect(screen.getByRole("button", { name: "Polyline" })).toBeDisabled();
    });
  });

  describe("status rings", () => {
    it("is hidden when the host does not wire it", () => {
      renderOpen();
      expect(screen.queryByRole("group", { name: "Ring type" })).not.toBeInTheDocument();
    });

    it("offers Outer / Inset only — a global setting, no per-node default", () => {
      renderOpen({ ringType: "outer", onRingTypeChange: () => {} });
      const group = screen.getByRole("group", { name: "Ring type" });
      expect(
        within(group)
          .getAllByRole("button")
          .map((o) => o.textContent),
      ).toEqual(["Outer", "Inset"]);
    });

    it("shows Outer when the store holds no ring type", () => {
      renderOpen({ ringType: null, onRingTypeChange: () => {} });
      expect(screen.getByRole("button", { name: "Outer" })).toHaveAttribute("aria-pressed", "true");
    });

    it("reports the picked ring type", () => {
      const onRingTypeChange = vi.fn();
      renderOpen({ ringType: "outer", onRingTypeChange });
      fireEvent.click(screen.getByRole("button", { name: "Inset" }));
      expect(onRingTypeChange).toHaveBeenCalledWith("inset");
    });
  });

  describe("theme", () => {
    it("is hidden when the host does not wire it", () => {
      renderOpen();
      expect(screen.queryByRole("group", { name: "Theme" })).not.toBeInTheDocument();
    });

    it("presses Light or Dark to match the current theme", () => {
      const { rerenderWith } = renderOpen({ darkMode: false, onDarkModeChange: () => {} });
      expect(screen.getByRole("button", { name: "Light" })).toHaveAttribute("aria-pressed", "true");
      rerenderWith({ darkMode: true, onDarkModeChange: () => {} });
      expect(screen.getByRole("button", { name: "Dark" })).toHaveAttribute("aria-pressed", "true");
    });

    it("reports dark mode on when Dark is picked", () => {
      const onDarkModeChange = vi.fn();
      renderOpen({ darkMode: false, onDarkModeChange });
      fireEvent.click(screen.getByRole("button", { name: "Dark" }));
      expect(onDarkModeChange).toHaveBeenCalledWith(true);
    });
  });

  describe("wave animation switch", () => {
    const animationSwitch = () => screen.getByRole("switch", { name: "Wave animation" });

    it("is hidden when the host does not wire it", () => {
      renderOpen();
      expect(screen.queryByRole("switch")).not.toBeInTheDocument();
    });

    it("is a switch with a fixed name whose state is aria-checked", () => {
      const { rerenderWith } = renderOpen({
        cometAnimation: true,
        onCometAnimationChange: () => {},
      });
      expect(animationSwitch()).toHaveAttribute("aria-checked", "true");
      rerenderWith({ cometAnimation: false, onCometAnimationChange: () => {} });
      expect(animationSwitch()).toHaveAttribute("aria-checked", "false");
    });

    it("treats the animation as on when no state is given", () => {
      renderOpen({ onCometAnimationChange: () => {} });
      expect(animationSwitch()).toHaveAttribute("aria-checked", "true");
    });

    it("reports the flipped state", () => {
      const onCometAnimationChange = vi.fn();
      renderOpen({ cometAnimation: true, onCometAnimationChange });
      fireEvent.click(animationSwitch());
      expect(onCometAnimationChange).toHaveBeenCalledWith(false);
    });

    it("says why, under the switch, while a busy canvas holds the animation back", () => {
      const { unmount } = renderOpen({ cometAnimation: true, onCometAnimationChange: () => {} });
      const litClasses = animationSwitch().className;
      unmount();

      renderOpen({ cometAnimation: true, onCometAnimationChange: () => {}, animationPaused: true });
      expect(animationSwitch()).toHaveAttribute("data-animation-paused", "busy");
      // Still "on" for assistive tech — the user's switch has not moved…
      expect(animationSwitch()).toHaveAttribute("aria-checked", "true");
      // …but it no longer looks like the lit, animating switch…
      expect(animationSwitch().className).not.toBe(litClasses);
      // …and the reason is written out, and tied to the switch.
      expect(animationSwitch()).toHaveAccessibleDescription(
        "Paused — too many nodes are running to animate smoothly.",
      );
    });

    it("names reduced motion as the reason for a user whose system asks for it", () => {
      userPrefersReducedMotion();
      renderOpen({ onCometAnimationChange: () => {}, animationPaused: true });
      expect(animationSwitch()).toHaveAttribute("data-animation-paused", "reduced-motion");
      expect(animationSwitch()).toHaveAccessibleDescription(
        "Paused — your system asks for reduced motion.",
      );
    });

    it("does not claim a pause when the user has switched the animation off", () => {
      renderOpen({
        cometAnimation: false,
        onCometAnimationChange: () => {},
        animationPaused: true,
      });
      expect(animationSwitch()).not.toHaveAttribute("data-animation-paused");
      expect(screen.queryByText(/^Paused/)).not.toBeInTheDocument();
    });

    it("does not claim a pause while the canvas animates normally", () => {
      renderOpen({ onCometAnimationChange: () => {} });
      expect(animationSwitch()).not.toHaveAttribute("data-animation-paused");
      expect(animationSwitch()).not.toHaveAttribute("aria-describedby");
    });
  });

  describe("wave-size slider", () => {
    // The name is on the thumb — the element a screen reader focuses.
    const waveSizeThumb = () => screen.getByRole("slider", { name: "Wave size" });

    it("is hidden when the host does not wire it", () => {
      renderOpen({ waveSize: 1.5 });
      expect(screen.queryByLabelText("Wave size")).not.toBeInTheDocument();
    });

    it("shows the current size on the slider and as a percentage", () => {
      renderOpen({ waveSize: 1.2, onWaveSizeChange: () => {} });
      expect(waveSizeThumb()).toHaveAttribute("aria-valuenow", "1.2");
      // Announced as a percentage, not as the bare multiplier.
      expect(waveSizeThumb()).toHaveAttribute("aria-valuetext", "120%");
      expect(screen.getByText("120%")).toHaveAttribute("data-slider-readout");
    });

    it("rests in the middle of its track at the default size, reading 100%", () => {
      renderOpen({ onWaveSizeChange: () => {} });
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
      renderOpen({ waveSize: 1, onWaveSizeChange });
      fireEvent.keyDown(waveSizeThumb(), { key: "ArrowRight" });
      expect(onWaveSizeChange).toHaveBeenLastCalledWith(1.1);
    });

    it("spans the supported range", () => {
      renderOpen({ waveSize: 1, onWaveSizeChange: () => {} });
      expect(waveSizeThumb()).toHaveAttribute("aria-valuemin", String(WAVE_SIZE.min));
      expect(waveSizeThumb()).toHaveAttribute("aria-valuemax", String(WAVE_SIZE.max));
    });

    it("falls back to the default size when none is given", () => {
      renderOpen({ onWaveSizeChange: () => {} });
      expect(screen.getByText("100%")).toBeInTheDocument();
    });

    it("reports the new size when the slider is moved", () => {
      const onWaveSizeChange = vi.fn();
      renderOpen({ waveSize: 1, onWaveSizeChange });
      fireEvent.keyDown(waveSizeThumb(), { key: "End" });
      expect(onWaveSizeChange).toHaveBeenLastCalledWith(WAVE_SIZE.max);
      fireEvent.keyDown(waveSizeThumb(), { key: "Home" });
      expect(onWaveSizeChange).toHaveBeenLastCalledWith(WAVE_SIZE.min);
    });

    it("is disabled while the animation is off — there is no wave to size", () => {
      renderOpen({
        cometAnimation: false,
        onCometAnimationChange: () => {},
        onWaveSizeChange: () => {},
      });
      expect(screen.getByLabelText("Wave size")).toHaveAttribute("data-disabled");
    });

    it("is enabled while the animation is on, or when the canvas has no animation switch", () => {
      const { unmount } = renderOpen({
        cometAnimation: true,
        onCometAnimationChange: () => {},
        onWaveSizeChange: () => {},
      });
      expect(screen.getByLabelText("Wave size")).not.toHaveAttribute("data-disabled");
      unmount();

      renderOpen({ onWaveSizeChange: () => {} });
      expect(screen.getByLabelText("Wave size")).not.toHaveAttribute("data-disabled");
    });

    it("is disabled with the other settings while a layout runs", () => {
      renderOpen({ onWaveSizeChange: () => {}, disabled: true });
      expect(screen.getByLabelText("Wave size")).toHaveAttribute("data-disabled");
    });

    it("is disabled while a busy canvas holds the animation back", () => {
      renderOpen({ onWaveSizeChange: () => {}, animationPaused: true });
      expect(screen.getByLabelText("Wave size")).toHaveAttribute("data-disabled");
    });

    it("is disabled for a user whose system asks for reduced motion", () => {
      userPrefersReducedMotion();
      renderOpen({ onWaveSizeChange: () => {} });
      expect(screen.getByLabelText("Wave size")).toHaveAttribute("data-disabled");
    });
  });
});
