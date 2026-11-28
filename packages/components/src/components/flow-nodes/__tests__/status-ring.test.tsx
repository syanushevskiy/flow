import { afterEach, describe, expect, it, vi } from "vitest";
import { render } from "@testing-library/react";
import type { WaveTiming } from "com.db.tws.xsight.flow.api";
import {
  DEFAULT_WAVE_SPEED,
  EMPTY_PROGRESS_WAVE,
  SATURATED_PROGRESS_WAVE,
  type ProgressWave,
} from "com.db.tws.xsight.flow.core";
import { StatusRing, type StatusRingProps } from "../status-ring";
import { HandleOrientationContext, type HandleOrientation } from "../handle-orientation-context";
import { FlowRenderPrefsProvider } from "../../flow-render-prefs-context";
import { ProgressWaveProvider } from "../../progress-wave-context";

interface Canvas {
  cometAnimation?: boolean;
  /** Switched on, but too many nodes are running to animate. */
  animationPaused?: boolean;
  orientation?: HandleOrientation;
  wave?: ProgressWave;
}

function renderRing(props: StatusRingProps, canvas: Canvas = {}) {
  const {
    cometAnimation = true,
    animationPaused = false,
    orientation = "horizontal",
    wave = EMPTY_PROGRESS_WAVE,
  } = canvas;
  return render(
    <FlowRenderPrefsProvider prefs={{ cometAnimation, animationPaused }}>
      <ProgressWaveProvider value={wave}>
        <HandleOrientationContext.Provider value={orientation}>
          <StatusRing {...props} />
        </HandleOrientationContext.Provider>
      </ProgressWaveProvider>
    </FlowRenderPrefsProvider>,
  );
}

const svgOf = (container: HTMLElement) => container.querySelector("svg");
const streakOf = (container: HTMLElement) => container.querySelector("[data-wave-streak]");
const trackOf = (container: HTMLElement) =>
  container.querySelector("[data-wave-track]")?.getAttribute("d");

/** The id of the node every ring in these tests belongs to. */
const NODE = "node-1";

/** A canvas whose wave is on {@link NODE}'s ring with the given timing. */
const waveOnNode = (timing: WaveTiming): ProgressWave => ({
  nodeWave: new Map([[NODE, timing]]),
  edgeWave: new Map(),
  saturated: false,
});

/** The wave crosses this ring from 1 s to 2 s of a 4 s cycle. */
const CROSSING = waveOnNode({ start: 1, duration: 1, cycle: 4 });
/** The wave lands on this ring at 3 s and laps it every 2 s. */
const LANDING = waveOnNode({ start: 3, duration: 2, cycle: 2 });

// An inset ring round a body 100 px tall: its line runs 1 px inside a
// 240 × 102 px node, with 8 px corners. Written out by hand so these
// tests do not lean on the geometry helpers they are meant to check.
const INSET_OVER_THE_TOP = "M 1 40 L 1 9 A 8 8 0 0 1 9 1 L 231 1 A 8 8 0 0 1 239 9 L 239 40";
const INSET_ROUND_THE_BOTTOM = "L 239 93 A 8 8 0 0 1 231 101 L 9 101 A 8 8 0 0 1 1 93 L 1 40";
const INSET_DOWN_THE_RIGHT =
  "M 120 1 L 231 1 A 8 8 0 0 1 239 9 L 239 93 A 8 8 0 0 1 231 101 L 120 101";

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("StatusRing", () => {
  describe("the ring itself", () => {
    it.each(["success", "running", "failed"] as const)(
      "draws a %s ring in its colour",
      (status) => {
        const { container } = render(<StatusRing status={status} height={100} />);
        expect(container.querySelector("svg > rect")).toHaveAttribute(
          "stroke",
          `var(--color-node-${status})`,
        );
      },
    );

    it("stands clear of the node by default, and hugs its border as an inset ring", () => {
      const outer = render(<StatusRing status="success" height={100} />);
      const inset = render(<StatusRing status="success" height={100} variant="inset" />);
      expect(svgOf(outer.container)).toHaveAttribute("data-ring-variant", "outer");
      expect(svgOf(outer.container)).toHaveStyle({ top: "-22px", left: "-22px" });
      expect(svgOf(inset.container)).toHaveAttribute("data-ring-variant", "inset");
      expect(svgOf(inset.container)).toHaveStyle({ top: "-1px", left: "-1px" });
    });

    it("is exactly as big as the node it lies on, as an inset ring", () => {
      const { container } = render(<StatusRing status="success" height={100} variant="inset" />);
      // 240 px wide; the 100 px body plus its 1 px border top and bottom.
      expect(svgOf(container)).toHaveStyle({ width: "240px", height: "102px" });
    });

    it("lets the wave's swell and glow spill past its own box", () => {
      // An <svg> clips to its box by default, which shaved the outer half
      // of the swell off and left what looked like a second line inside.
      const { container } = render(<StatusRing status="running" height={100} />);
      expect(svgOf(container)?.getAttribute("class")).toContain("overflow-visible");
    });

    it("draws exactly one ring line when nothing else is going on", () => {
      const { container } = render(<StatusRing status="success" height={100} />);
      expect(container.querySelectorAll("svg > rect")).toHaveLength(1);
    });
  });

  describe("a node whose border is not the plain 1 px", () => {
    it("stays centred on a node with a thick accent down one side", () => {
      // An initiation node: 4 px on the left, 1 px elsewhere.
      const { container } = render(
        <StatusRing
          status="running"
          height={100}
          variant="inset"
          border={{ top: 1, right: 1, bottom: 1, left: 4 }}
        />,
      );
      // Back over the whole accent, and no wider than the node itself.
      expect(svgOf(container)).toHaveStyle({ top: "-1px", left: "-4px", width: "240px" });
    });

    it("grows with a border that is thicker all round", () => {
      // A subflow node: 2 px on every side.
      const { container } = render(
        <StatusRing
          status="success"
          height={100}
          variant="inset"
          border={{ top: 2, right: 2, bottom: 2, left: 2 }}
        />,
      );
      expect(svgOf(container)).toHaveStyle({ top: "-2px", left: "-2px", height: "104px" });
    });
  });

  describe("a running ring", () => {
    it("keeps a wave circling it even when it is on no wave path", () => {
      const { container } = renderRing({ status: "running", height: 100, variant: "inset" });
      expect(streakOf(container)).toHaveAttribute("data-wave-streak", "loop");
    });

    it("laps at the wave's own speed when it is on no wave path", () => {
      const { container } = renderRing({ status: "running", height: 100, variant: "inset" });
      // 238 × 100 px with 8 px corners.
      const lap = (2 * (238 + 100) - 64 + 2 * Math.PI * 8) / DEFAULT_WAVE_SPEED;
      expect(streakOf(container)).toHaveAttribute("data-wave-start", "0.000");
      expect(streakOf(container)).toHaveAttribute("data-wave-duration", lap.toFixed(3));
      expect(streakOf(container)).toHaveAttribute("data-wave-cycle", lap.toFixed(3));
    });

    it("takes its lap and its landing moment from the wave path it anchors", () => {
      const { container } = renderRing(
        { status: "running", height: 100, nodeId: NODE },
        { wave: LANDING },
      );
      expect(streakOf(container)).toHaveAttribute("data-wave-streak", "loop");
      expect(streakOf(container)).toHaveAttribute("data-wave-start", "3.000");
      expect(streakOf(container)).toHaveAttribute("data-wave-duration", "2.000");
      expect(streakOf(container)).toHaveAttribute("data-wave-cycle", "2.000");
    });

    it("ignores a wave path that belongs to some other node", () => {
      const { container } = renderRing(
        { status: "running", height: 100, nodeId: "someone-else" },
        { wave: LANDING },
      );
      expect(streakOf(container)).toHaveAttribute("data-wave-start", "0.000");
    });

    it("circles the whole ring clockwise, starting where edges arrive", () => {
      const { container } = renderRing({ status: "running", height: 100, variant: "inset" });
      expect(trackOf(container)).toBe(`${INSET_OVER_THE_TOP} ${INSET_ROUND_THE_BOTTOM}`);
    });

    it("draws the wave in the ring's own colour", () => {
      const { container } = renderRing({ status: "running", height: 100 });
      expect(streakOf(container)).toHaveAttribute("color", "var(--color-node-running)");
    });

    it("stays still when too many nodes are running to animate", () => {
      const { container } = renderRing(
        { status: "running", height: 100 },
        { animationPaused: true, wave: SATURATED_PROGRESS_WAVE },
      );
      expect(streakOf(container)).toBeNull();
      expect(container.querySelectorAll("svg > rect")).toHaveLength(1);
    });
  });

  describe("a ring the wave crosses on its way to a running node", () => {
    it("shows the wave crossing it, on the derived schedule", () => {
      const { container } = renderRing(
        { status: "success", height: 100, nodeId: NODE },
        { wave: CROSSING },
      );
      expect(streakOf(container)).toHaveAttribute("data-wave-streak", "transit");
      expect(streakOf(container)).toHaveAttribute("data-wave-start", "1.000");
      expect(streakOf(container)).toHaveAttribute("data-wave-duration", "1.000");
      expect(streakOf(container)).toHaveAttribute("data-wave-cycle", "4.000");
    });

    it("crosses a failed ring too, in the failed colour", () => {
      const { container } = renderRing(
        { status: "failed", height: 100, nodeId: NODE },
        { wave: CROSSING },
      );
      expect(streakOf(container)).toHaveAttribute("data-wave-streak", "transit");
      expect(streakOf(container)).toHaveAttribute("color", "var(--color-node-failed)");
    });

    it("shows no wave when it is on no wave path", () => {
      const { container } = renderRing({ status: "success", height: 100, nodeId: NODE });
      expect(streakOf(container)).toBeNull();
    });

    it("shows no wave when it does not know which node it belongs to", () => {
      const { container } = renderRing({ status: "success", height: 100 }, { wave: CROSSING });
      expect(streakOf(container)).toBeNull();
    });

    it("routes the wave from the left side to the right side, over the top, in a horizontal layout", () => {
      const { container } = renderRing(
        { status: "success", height: 100, variant: "inset", nodeId: NODE },
        { wave: CROSSING },
      );
      expect(trackOf(container)).toBe(INSET_OVER_THE_TOP);
    });

    it("routes the wave from the top to the bottom, down the right side, in a vertical layout", () => {
      const { container } = renderRing(
        { status: "success", height: 100, variant: "inset", nodeId: NODE },
        { orientation: "vertical", wave: CROSSING },
      );
      expect(trackOf(container)).toBe(INSET_DOWN_THE_RIGHT);
    });

    it("keeps the same horizontal route however tall the node is — it runs over the top", () => {
      const short = renderRing(
        { status: "success", height: 100, nodeId: NODE },
        { wave: CROSSING },
      );
      const tall = renderRing({ status: "success", height: 180, nodeId: NODE }, { wave: CROSSING });
      expect(trackOf(tall.container)).toBe(trackOf(short.container));
    });
  });

  describe("a ring whose node changes height", () => {
    it("re-routes the lap round the new ring", () => {
      const { container, rerender } = render(
        <StatusRing status="running" height={100} variant="inset" />,
      );
      expect(trackOf(container)).toContain("L 239 93 ");

      rerender(<StatusRing status="running" height={180} variant="inset" />);

      // The right side now runs 80 px further down before the bottom corner.
      expect(trackOf(container)).toContain("L 239 173 ");
    });
  });

  describe("status effects that play once", () => {
    const flashOf = (container: HTMLElement) => container.querySelector("[data-ring-flash]");

    it("fades the ring in when it has just appeared", () => {
      const { container } = renderRing({ status: "success", height: 100, appeared: true });
      expect(svgOf(container)?.getAttribute("class")).toContain("ringAppear");
    });

    it("flashes when the ring has just turned failed", () => {
      const { container } = renderRing({ status: "failed", height: 100, flash: true });
      expect(flashOf(container)).not.toBeNull();
    });

    it("plays neither while the canvas animation is switched off", () => {
      const { container } = renderRing(
        { status: "failed", height: 100, appeared: true, flash: true },
        { cometAnimation: false },
      );
      expect(svgOf(container)?.getAttribute("class")).not.toContain("ringAppear");
      expect(flashOf(container)).toBeNull();
    });

    it("still plays both on a canvas too busy to animate the wave", () => {
      // The wave pauses past twelve running nodes; these play once and
      // cost nothing — and a failure most needs to be seen on a busy run.
      const { container } = renderRing(
        { status: "failed", height: 100, appeared: true, flash: true },
        { animationPaused: true, wave: SATURATED_PROGRESS_WAVE },
      );
      expect(svgOf(container)?.getAttribute("class")).toContain("ringAppear");
      expect(flashOf(container)).not.toBeNull();
      // …while the wave itself stays away.
      expect(streakOf(container)).toBeNull();
    });

    it("leaves reduced motion to the stylesheet", () => {
      const { container } = renderRing({
        status: "failed",
        height: 100,
        appeared: true,
        flash: true,
      });
      expect(svgOf(container)?.getAttribute("class")).toContain("motion-reduce:animate-none");
      expect(flashOf(container)?.getAttribute("class")).toContain("motion-reduce:hidden");
    });
  });

  describe("when the wave is switched off", () => {
    it("draws no wave while the canvas animation is off — the ring stays", () => {
      const running = renderRing({ status: "running", height: 100 }, { cometAnimation: false });
      const crossed = renderRing(
        { status: "success", height: 100, nodeId: NODE },
        { cometAnimation: false, wave: CROSSING },
      );
      expect(streakOf(running.container)).toBeNull();
      expect(streakOf(crossed.container)).toBeNull();
      expect(running.container.querySelectorAll("svg > rect")).toHaveLength(1);
    });

    it("draws no wave for a user who asks for reduced motion", () => {
      vi.stubGlobal("matchMedia", (query: string) => ({
        matches: query.includes("prefers-reduced-motion"),
        addEventListener: () => {},
        removeEventListener: () => {},
      }));
      const { container } = renderRing(
        { status: "running", height: 100, nodeId: NODE },
        { wave: LANDING },
      );
      expect(streakOf(container)).toBeNull();
      expect(container.querySelectorAll("svg > rect")).toHaveLength(1);
    });
  });
});
