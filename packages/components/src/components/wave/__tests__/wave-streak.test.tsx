import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { render } from "@testing-library/react";
import { WAVE_SIZE } from "com.db.tws.xsight.flow.core";
import { FlowRenderPrefsProvider } from "../../flow-render-prefs-context";
import { WAVE_HALO_BLUR } from "../wave.constants";
import { WaveStreak, type WaveStreakProps } from "../wave-streak";

/** A wave that enters at 1 s, takes 2 s to cross and comes round every 10 s. */
const TRANSIT = { start: 1, duration: 2, cycle: 10 } as const;
/** A wave that laps a closed line every 4 s. */
const LOOP = { closed: true, start: 0, duration: 4, cycle: 4 } as const;

const base = { path: "M 0 0 L 200 0", color: "tomato", baseWidth: 2 };

const renderStreak = (props: WaveStreakProps, waveSize?: number) =>
  render(
    <FlowRenderPrefsProvider prefs={{ cometAnimation: true, waveSize }}>
      <svg>
        <WaveStreak {...props} />
      </svg>
    </FlowRenderPrefsProvider>,
  );

const layersOf = (container: HTMLElement) => [...container.querySelectorAll("[data-wave-layer]")];
const outlineOf = (container: HTMLElement, layer: string) =>
  container.querySelector(`[data-wave-layer="${layer}"]`)?.getAttribute("d");

/** Largest distance of any outline point from the horizontal line the wave travels. */
const halfWidthOf = (outline: string): number =>
  Math.max(
    ...outline
      .replace(/[MZ]/g, "")
      .split("L")
      .map((pair) => Math.abs(Number(pair.trim().split(" ")[1]))),
  );

// ── A hand-driven frame clock ─────────────────────────────────────────────

let scheduled: Map<number, FrameRequestCallback>;
let lastId: number;

/** Runs one animation frame at `seconds` on the wave clock. */
function frameAt(seconds: number): void {
  const due = [...scheduled.values()];
  scheduled.clear();
  due.forEach((callback) => callback(seconds * 1000));
}

beforeEach(() => {
  scheduled = new Map();
  lastId = 0;
  vi.stubGlobal("requestAnimationFrame", (callback: FrameRequestCallback) => {
    lastId += 1;
    scheduled.set(lastId, callback);
    return lastId;
  });
  vi.stubGlobal("cancelAnimationFrame", (id: number) => {
    scheduled.delete(id);
  });
});

afterEach(() => {
  vi.unstubAllGlobals();
});

// ── Path measurement jsdom does not have ──────────────────────────────────

type Measurable = { getTotalLength?: () => number; getPointAtLength?: (at: number) => DOMPoint };
const svgPrototype = SVGElement.prototype as unknown as Measurable;

/** Makes every SVG path measure as a straight line `length` px long, right or down. */
function measurePathsAs(length: number, direction: "right" | "down" = "right"): void {
  svgPrototype.getTotalLength = () => length;
  svgPrototype.getPointAtLength = (at: number) =>
    (direction === "right" ? { x: at, y: 0 } : { x: 0, y: at }) as DOMPoint;
}

function stopMeasuringPaths(): void {
  delete svgPrototype.getTotalLength;
  delete svgPrototype.getPointAtLength;
}

describe("WaveStreak", () => {
  describe("what it renders", () => {
    it("marks the streak with how the wave moves on it", () => {
      const transit = renderStreak({ ...base, ...TRANSIT });
      const loop = renderStreak({ ...base, ...LOOP });
      expect(transit.container.querySelector("[data-wave-streak]")).toHaveAttribute(
        "data-wave-streak",
        "transit",
      );
      expect(loop.container.querySelector("[data-wave-streak]")).toHaveAttribute(
        "data-wave-streak",
        "loop",
      );
    });

    it("mirrors a crossing's timing in seconds, to the millisecond", () => {
      const { container } = renderStreak({ ...base, ...TRANSIT, start: 1.23456 });
      const streak = container.querySelector("[data-wave-streak]");
      expect(streak).toHaveAttribute("data-wave-start", "1.235");
      expect(streak).toHaveAttribute("data-wave-duration", "2.000");
      expect(streak).toHaveAttribute("data-wave-cycle", "10.000");
    });

    it("draws in the colour of the line it belongs to", () => {
      const { container } = renderStreak({ ...base, ...TRANSIT });
      expect(container.querySelector("[data-wave-streak]")).toHaveAttribute("color", "tomato");
    });

    it("carries the route it travels, unpainted", () => {
      const { container } = renderStreak({ ...base, ...TRANSIT });
      const track = container.querySelector("[data-wave-track]");
      expect(track).toHaveAttribute("d", "M 0 0 L 200 0");
      expect(track).toHaveAttribute("fill", "none");
    });

    it("stacks a glow, a body and a core, in that order", () => {
      const { container } = renderStreak({ ...base, ...TRANSIT });
      expect(layersOf(container).map((layer) => layer.getAttribute("data-wave-layer"))).toEqual([
        "halo",
        "body",
        "core",
      ]);
    });

    it("blurs only the glow, through a filter of its own", () => {
      const { container } = renderStreak({ ...base, ...TRANSIT });
      const filterId = container.querySelector("filter")?.getAttribute("id");
      expect(filterId).toBeTruthy();
      expect(container.querySelector('[data-wave-layer="halo"]')).toHaveAttribute(
        "filter",
        `url(#${filterId})`,
      );
      expect(container.querySelector('[data-wave-layer="body"]')).not.toHaveAttribute("filter");
      expect(container.querySelector('[data-wave-layer="core"]')).not.toHaveAttribute("filter");
    });

    it("gives every streak on a canvas its own filter id, safe to use in a url()", () => {
      // Ids are document-global: two streaks sharing one would share a blur.
      const { container } = render(
        <svg>
          <WaveStreak {...base} {...TRANSIT} />
          <WaveStreak {...base} {...LOOP} />
        </svg>,
      );
      const ids = [...container.querySelectorAll("filter")].map((filter) => filter.id);
      expect(new Set(ids).size).toBe(2);
      for (const id of ids) expect(id).toMatch(/^[\w-]+$/);
    });

    it("does not catch the pointer", () => {
      const { container } = renderStreak({ ...base, ...TRANSIT });
      expect(container.querySelector("[data-wave-streak]")?.getAttribute("class")).toContain(
        "pointer-events-none",
      );
    });
  });

  describe("where the browser cannot measure paths (jsdom)", () => {
    it("renders without drawing anything, and without starting the clock", () => {
      const { container } = renderStreak({ ...base, ...LOOP });
      expect(layersOf(container).every((layer) => !layer.hasAttribute("d"))).toBe(true);
      expect(scheduled.size).toBe(0);
    });
  });

  describe("drawing the swell, frame by frame", () => {
    beforeEach(() => measurePathsAs(200));
    afterEach(stopMeasuringPaths);

    it("draws nothing before the first frame", () => {
      const { container } = renderStreak({ ...base, ...TRANSIT });
      expect(layersOf(container).every((layer) => !layer.hasAttribute("d"))).toBe(true);
    });

    it("draws all three layers while the wave is on the line", () => {
      const { container } = renderStreak({ ...base, ...TRANSIT });
      frameAt(2);
      for (const layer of ["halo", "body", "core"]) {
        expect(outlineOf(container, layer)).toMatch(/^M .* Z$/);
      }
    });

    it("leaves the layers blank while the wave has not arrived", () => {
      const { container } = renderStreak({ ...base, ...TRANSIT });
      frameAt(0.5);
      expect(layersOf(container).every((layer) => !layer.getAttribute("d"))).toBe(true);
    });

    it("blanks the layers once the wave has passed", () => {
      const { container } = renderStreak({ ...base, ...TRANSIT });
      frameAt(2);
      frameAt(6);
      expect(layersOf(container).map((layer) => layer.getAttribute("d"))).toEqual(["", "", ""]);
    });

    it("does not touch the DOM again while the wave stays away", () => {
      const { container } = renderStreak({ ...base, ...TRANSIT });
      frameAt(2);
      frameAt(6);
      const writes = vi.spyOn(Element.prototype, "setAttribute");
      frameAt(7);
      frameAt(8);
      expect(writes).not.toHaveBeenCalled();
      writes.mockRestore();
      expect(outlineOf(container, "body")).toBe("");
    });

    it("draws the wave again when it comes round the next cycle", () => {
      const { container } = renderStreak({ ...base, ...TRANSIT });
      frameAt(2);
      const firstPass = outlineOf(container, "body");
      frameAt(6);
      frameAt(12);
      expect(outlineOf(container, "body")).toBe(firstPass);
    });

    it("moves the swell along the line from frame to frame", () => {
      const { container } = renderStreak({ ...base, ...TRANSIT });
      frameAt(1.5);
      const early = outlineOf(container, "body");
      frameAt(2.5);
      expect(outlineOf(container, "body")).not.toBe(early);
    });

    it("keeps a circling wave drawn on every frame", () => {
      const { container } = renderStreak({ ...base, ...LOOP });
      for (const at of [0.1, 1, 2.7, 3.99, 4.2]) {
        frameAt(at);
        expect(outlineOf(container, "body")).toMatch(/^M .* Z$/);
      }
    });

    it("draws the body wider than the line, the glow wider still, and the core inside both", () => {
      // The swell (112 px) is fully on the 200 px line with its peak inside.
      const { container } = renderStreak({ ...base, start: 0, duration: 1, cycle: 9 });
      frameAt(0.9);
      const halo = halfWidthOf(outlineOf(container, "halo")!);
      const body = halfWidthOf(outlineOf(container, "body")!);
      const core = halfWidthOf(outlineOf(container, "core")!);
      // Half of the 2 px line plus its 4.2 px of swell.
      expect(body).toBeCloseTo(3.1, 1);
      expect(halo).toBeGreaterThan(body);
      expect(core).toBeLessThan(body);
      expect(core).toBeGreaterThan(0);
    });

    it("stops drawing and clears its outlines when it unmounts", () => {
      const { container, unmount } = renderStreak({ ...base, ...LOOP });
      frameAt(1);
      const layers = layersOf(container);
      expect(scheduled.size).toBe(1);

      unmount();

      expect(scheduled.size).toBe(0);
      expect(layers.every((layer) => !layer.hasAttribute("d"))).toBe(true);
    });

    it("re-times itself when the wave's timing changes", () => {
      const { container, rerender } = renderStreak({ ...base, ...TRANSIT });
      frameAt(5);
      expect(outlineOf(container, "body")).toBeFalsy();

      rerender(
        <FlowRenderPrefsProvider prefs={{ cometAnimation: true }}>
          <svg>
            <WaveStreak {...base} start={4} duration={2} cycle={10} />
          </svg>
        </FlowRenderPrefsProvider>,
      );
      frameAt(5);

      expect(outlineOf(container, "body")).toMatch(/^M .* Z$/);
    });

    it("measures the line once, however often the timing changes", () => {
      const measure = vi.fn(() => 200);
      svgPrototype.getTotalLength = measure;
      const { rerender } = renderStreak({ ...base, ...TRANSIT });
      const walks = measure.mock.calls.length;

      for (const start of [2, 3, 4]) {
        rerender(
          <FlowRenderPrefsProvider prefs={{ cometAnimation: true }}>
            <svg>
              <WaveStreak {...base} start={start} duration={2} cycle={10} />
            </svg>
          </FlowRenderPrefsProvider>,
        );
      }

      expect(measure.mock.calls.length).toBe(walks);
    });

    it("measures again when the line itself changes", () => {
      const measure = vi.fn(() => 200);
      svgPrototype.getTotalLength = measure;
      const { rerender } = renderStreak({ ...base, ...TRANSIT });
      const walks = measure.mock.calls.length;

      rerender(
        <FlowRenderPrefsProvider prefs={{ cometAnimation: true }}>
          <svg>
            <WaveStreak {...base} path="M 0 0 L 300 0" {...TRANSIT} />
          </svg>
        </FlowRenderPrefsProvider>,
      );

      expect(measure.mock.calls.length).toBeGreaterThan(walks);
    });
  });

  describe("a wave circling a closed line", () => {
    beforeEach(() => measurePathsAs(200));
    afterEach(stopMeasuringPaths);

    /** How much of the line the body outline covers, in px along it. */
    const reachOf = (container: HTMLElement): number => {
      const along = outlineOf(container, "body")!
        .replace(/[MZ]/g, "")
        .split("L")
        .map((pair) => Number(pair.trim().split(" ")[0]));
      return Math.max(...along) - Math.min(...along);
    };

    it("never lets the swell cover more than half of a lap, however big the wave", () => {
      // A quick lap: at its biggest, the swell would be longer than the whole lap.
      const { container } = renderStreak(
        { ...base, closed: true, start: 0, duration: 0.4, cycle: 0.4 },
        WAVE_SIZE.max,
      );
      // Mid-lap, so the swell does not straddle the seam of the line.
      frameAt(0.3);
      // Half of the 200 px line, plus the swell's rounded ends.
      expect(reachOf(container)).toBeLessThanOrEqual(100 + 16);
    });

    it("draws the swell at its designed length when the lap has room for it", () => {
      // 4 s a lap on a 200 px line: the designed swell is far shorter than half.
      const { container } = renderStreak({ ...base, ...LOOP });
      frameAt(3);
      expect(reachOf(container)).toBeLessThan(60);
      expect(reachOf(container)).toBeGreaterThan(10);
    });
  });

  describe("the wave size preference", () => {
    beforeEach(() => measurePathsAs(600));
    afterEach(stopMeasuringPaths);

    const blurOf = (container: HTMLElement) =>
      Number(container.querySelector("feGaussianBlur")?.getAttribute("stdDeviation"));

    it("uses the designed size when the canvas does not set one", () => {
      const { container } = renderStreak({ ...base, ...TRANSIT });
      expect(blurOf(container)).toBe(WAVE_HALO_BLUR);
    });

    it("scales the glow's blur with the size", () => {
      expect(blurOf(renderStreak({ ...base, ...TRANSIT }, 1.5).container)).toBeCloseTo(
        WAVE_HALO_BLUR * 1.5,
        6,
      );
      expect(blurOf(renderStreak({ ...base, ...TRANSIT }, 0.5).container)).toBeCloseTo(
        WAVE_HALO_BLUR * 0.5,
        6,
      );
    });

    it("holds a size outside the supported range to its nearest limit", () => {
      expect(blurOf(renderStreak({ ...base, ...TRANSIT }, 50).container)).toBeCloseTo(
        WAVE_HALO_BLUR * WAVE_SIZE.max,
        6,
      );
      expect(blurOf(renderStreak({ ...base, ...TRANSIT }, 0).container)).toBeCloseTo(
        WAVE_HALO_BLUR * WAVE_SIZE.min,
        6,
      );
      expect(blurOf(renderStreak({ ...base, ...TRANSIT }, Number.NaN).container)).toBe(
        WAVE_HALO_BLUR,
      );
    });

    it("makes the swell fatter and longer at a bigger size", () => {
      const motion = { start: 0, duration: 2, cycle: 9 } as const;
      const normal = renderStreak({ ...base, ...motion }, 1);
      const big = renderStreak({ ...base, ...motion }, 1.5);
      frameAt(1.5);

      const widthOf = (container: HTMLElement) => halfWidthOf(outlineOf(container, "body")!);
      // Half of: a 2 px line + 4.2 px of swell, against 2 px + 6.3 px.
      expect(widthOf(normal.container)).toBeCloseTo(3.1, 1);
      expect(widthOf(big.container)).toBeGreaterThan(4);
      expect(widthOf(big.container)).toBeLessThanOrEqual(4.15);
      expect(outlineOf(big.container, "body")!.length).toBeGreaterThan(
        outlineOf(normal.container, "body")!.length,
      );
    });
  });

  describe("an edge whose line starts underneath its source node", () => {
    beforeEach(() => measurePathsAs(300, "down"));
    afterEach(stopMeasuringPaths);

    /** Smallest y of any point of the body outline — how far up the swell reaches. */
    const topOf = (container: HTMLElement): number =>
      Math.min(
        ...outlineOf(container, "body")!
          .replace(/[MZ]/g, "")
          .split("L")
          .map((pair) => Number(pair.trim().split(" ")[1])),
      );

    it("starts the wave at the line's start when it has no hidden stretch", () => {
      const { container } = renderStreak({ ...base, start: 0, duration: 1, cycle: 9 });
      frameAt(0.2);
      expect(topOf(container)).toBeLessThan(5);
    });

    it("reports how much of the line the wave is drawn on — only the visible stretch", () => {
      const whole = renderStreak({ ...base, ...TRANSIT });
      const clipped = renderStreak({
        ...base,
        ...TRANSIT,
        ends: { from: { x: 0, y: 40 }, to: { x: 0, y: 300 } },
      });
      const lengthOf = (container: HTMLElement) =>
        container.querySelector("[data-wave-streak]")?.getAttribute("data-wave-length");
      expect(lengthOf(whole.container)).toBe("300.0");
      expect(lengthOf(clipped.container)).toBe("260.0");
    });

    it("stops reporting a length once it is gone", () => {
      const { container, unmount } = renderStreak({ ...base, ...TRANSIT });
      const streak = container.querySelector("[data-wave-streak]")!;
      expect(streak).toHaveAttribute("data-wave-length");
      unmount();
      expect(streak).not.toHaveAttribute("data-wave-length");
    });

    it("starts the wave at the handle the edge really leaves from", () => {
      const { container } = renderStreak({
        ...base,
        start: 0,
        duration: 1,
        cycle: 9,
        ends: { from: { x: 0, y: 40 }, to: { x: 0, y: 300 } },
      });
      frameAt(0.2);
      // Nothing above the handle but the swell's rounded end — at most half
      // its fattest width (8 px) back from where the wave starts.
      expect(topOf(container)).toBeGreaterThanOrEqual(40 - 4.01);
      expect(topOf(container)).toBeLessThan(45);
    });
  });
});
