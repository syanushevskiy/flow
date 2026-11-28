import { expect } from "@playwright/test";
import type { Page } from "@playwright/test";
import { getEditorFrame } from "./iframe";

/**
 * Shared helpers for the progress-wave features. They read the wave the
 * way a tester would inspect it in dev tools: every streak is a
 * `<g data-wave-streak>` carrying its timing in `data-wave-*` (seconds),
 * its route as `[data-wave-track]`, and one `<path data-wave-layer>` per
 * layer whose `d` is non-empty exactly while the swell is on that line.
 *
 * All positions are converted to *flow pixels* (screen px ÷ canvas zoom),
 * so assertions do not depend on how far `fitView` happened to zoom.
 */

export const WAVE_STREAK = "[data-wave-streak]";

/** Derived timings are rounded to the millisecond; allow a couple for float noise. */
export const TIME_TOLERANCE_S = 0.003;
/** Lines meet at a node's border or on its ring; a round end covers this much. */
export const JOIN_TOLERANCE_PX = 3;

export interface Point {
  x: number;
  y: number;
}

export type Side = "left" | "right" | "top" | "bottom";

export interface WaveSegment {
  /** Whether the streak is drawn on an edge or on a node's status ring. */
  on: "edge" | "node";
  /** Id of that edge or node. */
  id: string;
  /** `transit`: the wave crosses the line. `loop`: it circles a running ring. */
  mode: "transit" | "loop";
  /** Seconds into the cycle at which the wavefront enters the line. */
  start: number;
  /** Seconds the wavefront needs to cross it (one lap, for a loop). */
  duration: number;
  /** Seconds between two passes. */
  cycle: number;
  /** Length of the stretch the wave is drawn on, in px of the line's own drawing. */
  length: number;
  /** Where the route starts and ends, in flow px. */
  from: Point;
  to: Point;
  /** CSS colour the streak is drawn in (computed). */
  color: string;
  /** Layers rendered for the streak, back to front. */
  layers: string[];
}

/** `"edge:start->validate"` / `"node:sending"` — a stable name for a segment. */
export const segmentKey = (segment: Pick<WaveSegment, "on" | "id">): string =>
  `${segment.on}:${segment.id}`;

/** End of a segment's crossing, in seconds into the cycle. */
export const segmentEnd = (segment: WaveSegment): number => segment.start + segment.duration;

/**
 * Every wave streak currently rendered, in the order the wavefront
 * reaches them. Returns `[]` when no wave is drawn.
 */
export async function readWave(page: Page): Promise<WaveSegment[]> {
  const segments = await getEditorFrame(page)
    .locator(WAVE_STREAK)
    .evaluateAll((groups) => {
      const viewport = document.querySelector(".react-flow__viewport");
      const zoom = viewport ? new DOMMatrixReadOnly(getComputedStyle(viewport).transform).a : 1;
      return groups.map((group) => {
        const edge = group.closest(".react-flow__edge");
        const node = group.closest(".react-flow__node");
        const track = group.querySelector<SVGPathElement>("[data-wave-track]");
        const matrix = track?.getScreenCTM();
        const length = track?.getTotalLength() ?? 0;
        const at = (distance: number) => {
          if (!track || !matrix) return { x: 0, y: 0 };
          const local = track.getPointAtLength(distance);
          const screen = new DOMPoint(local.x, local.y).matrixTransform(matrix);
          return { x: screen.x / zoom, y: screen.y / zoom };
        };
        return {
          on: edge ? ("edge" as const) : ("node" as const),
          id: (edge ?? node)?.getAttribute("data-id") ?? "",
          mode: group.getAttribute("data-wave-streak") as "transit" | "loop",
          start: Number(group.getAttribute("data-wave-start")),
          duration: Number(group.getAttribute("data-wave-duration")),
          cycle: Number(group.getAttribute("data-wave-cycle")),
          // The part of the line the wave is really drawn on — an edge can
          // run on underneath its node, where the wave is not drawn.
          length: Number(group.getAttribute("data-wave-length")) || length,
          from: at(0),
          to: at(length),
          color: getComputedStyle(group).color,
          layers: [...group.querySelectorAll("[data-wave-layer]")].map(
            (layer) => layer.getAttribute("data-wave-layer") ?? "",
          ),
        };
      });
    });
  return segments.sort((a, b) => a.start - b.start || a.on.localeCompare(b.on));
}

/** Waits until the wave matches `predicate`, then returns it. Retries like any web-first assertion. */
export async function waveWhere(
  page: Page,
  description: string,
  predicate: (segments: WaveSegment[]) => boolean,
): Promise<WaveSegment[]> {
  let latest: WaveSegment[] = [];
  await expect
    .poll(
      async () => {
        latest = await readWave(page);
        return predicate(latest);
      },
      { message: `the progress wave should ${description}` },
    )
    .toBe(true);
  return latest;
}

/** The streak on one edge or node, once it is rendered. */
export async function waveOn(page: Page, on: WaveSegment["on"], id: string): Promise<WaveSegment> {
  const segments = await waveWhere(page, `be drawn on ${on} "${id}"`, (all) =>
    all.some((segment) => segment.on === on && segment.id === id),
  );
  return segments.find((segment) => segment.on === on && segment.id === id)!;
}

/** One animation frame: the clock time and which segments had the swell on them. */
export interface WaveFrame {
  /** Seconds on the wave's clock (the animation-frame timestamp). */
  at: number;
  /** Keys ({@link segmentKey}) of the segments drawn in this frame. */
  drawn: string[];
}

/**
 * Watches the wave for `seconds`, frame by frame, and reports which
 * segments were lit in each frame. This is the one place the suite
 * deliberately spends wall-clock time: it observes the animation itself.
 */
export async function watchWave(page: Page, seconds: number): Promise<WaveFrame[]> {
  return getEditorFrame(page)
    .locator(".react-flow")
    .first()
    .evaluate(
      (_root, duration) =>
        new Promise<{ at: number; drawn: string[] }[]>((resolve) => {
          const frames: { at: number; drawn: string[] }[] = [];
          const started = performance.now();
          const tick = (timestamp: number) => {
            const drawn = [...document.querySelectorAll("[data-wave-streak]")].flatMap((group) => {
              const body = group.querySelector('[data-wave-layer="body"]');
              if (!body?.getAttribute("d")) return [];
              const edge = group.closest(".react-flow__edge");
              const owner = edge ?? group.closest(".react-flow__node");
              return [`${edge ? "edge" : "node"}:${owner?.getAttribute("data-id") ?? ""}`];
            });
            frames.push({ at: timestamp / 1000, drawn });
            if (performance.now() - started < duration * 1000) requestAnimationFrame(tick);
            else resolve(frames);
          };
          requestAnimationFrame(tick);
        }),
      seconds,
    );
}

/** One moment a stretch was seen going from blank to lit. */
export interface LightUp {
  /** Clock time of the first frame it was seen lit, in seconds. */
  at: number;
  /**
   * How long before `at` it may have lit up without us seeing it sooner:
   * the two frames leading up to it. (A stretch is drawn on the first
   * frame at or after its start, and this watcher may run before the
   * wave's own drawing within a frame — so it can see that one frame late.)
   */
  window: number;
}

/**
 * Every time each stretch lit up — went from blank to drawn — while
 * watching, with the frame window it happened in. Timing is judged
 * against the frames that were really rendered, so a slow machine that
 * drops frames widens the window instead of failing the check.
 */
export function lightUps(frames: WaveFrame[]): Map<string, LightUp[]> {
  const seen = new Map<string, LightUp[]>();
  frames.slice(2).forEach((frame, index) => {
    // `index` is this frame's position minus two: the frame two back.
    const before = new Set(frames[index + 1].drawn);
    const window = frame.at - frames[index].at;
    frame.drawn
      .filter((key) => !before.has(key))
      .forEach((key) => seen.set(key, [...(seen.get(key) ?? []), { at: frame.at, window }]));
  });
  return seen;
}

/** Marks every wave streak on the canvas, so a later check can tell whether it was rebuilt. */
export async function markWave(page: Page): Promise<void> {
  await getEditorFrame(page)
    .locator(WAVE_STREAK)
    .evaluateAll((groups) =>
      groups.forEach((group) => {
        (group as Element & { waveMarked?: boolean }).waveMarked = true;
      }),
    );
}

/** How many wave streaks are on the canvas, and how many still carry the mark of {@link markWave}. */
export async function markedWave(page: Page): Promise<{ streaks: number; marked: number }> {
  return getEditorFrame(page)
    .locator(WAVE_STREAK)
    .evaluateAll((groups) => ({
      streaks: groups.length,
      marked: groups.filter((group) => (group as Element & { waveMarked?: boolean }).waveMarked)
        .length,
    }));
}

/** Gap between a node's edge and its ring line on each side, in flow px (negative: the ring is outside). */
export async function ringGaps(page: Page, nodeId: string): Promise<Record<Side, number>> {
  return getEditorFrame(page)
    .locator(`.react-flow__node[data-id="${nodeId}"]`)
    .evaluate((node) => {
      const viewport = document.querySelector(".react-flow__viewport");
      const zoom = viewport ? new DOMMatrixReadOnly(getComputedStyle(viewport).transform).a : 1;
      const body = node.getBoundingClientRect();
      const ring = node.querySelector("svg[data-status-ring] > rect")!.getBoundingClientRect();
      return {
        left: (ring.left - body.left) / zoom,
        right: (body.right - ring.right) / zoom,
        top: (ring.top - body.top) / zoom,
        bottom: (body.bottom - ring.bottom) / zoom,
      };
    });
}

/** How far the swell reaches at one spot on a ring, in px of the ring's own drawing. */
export interface SwellProfile {
  /** Widest the line got there, measured across it. */
  width: number;
  /** How far past the ring line's centre it reached, away from the node. */
  outward: number;
  /** How far past the ring line's centre it reached, towards the node. */
  inward: number;
}

/**
 * Measures the swell as it passes the middle of a ring's top side:
 * watches for `seconds` and reports the widest it got there. Works on any
 * node whose ring the wave travels over the top (every ring in a
 * horizontal layout; running rings in any layout).
 */
export async function measureSwell(
  page: Page,
  nodeId: string,
  seconds: number,
): Promise<SwellProfile> {
  return getEditorFrame(page)
    .locator(`.react-flow__node[data-id="${nodeId}"] svg[data-status-ring]`)
    .evaluate(
      (svg, duration) =>
        new Promise<{ width: number; outward: number; inward: number }>((resolve) => {
          const ring = svg.querySelector("rect") as SVGRectElement;
          const body = svg.querySelector('[data-wave-layer="body"]') as SVGPathElement;
          // Middle of the top side, on the ring line's centre.
          const x = ring.x.baseVal.value + ring.width.baseVal.value / 2;
          const centre = ring.y.baseVal.value;
          const step = 0.25;
          const reach = 40;
          const best = { width: 0, outward: 0, inward: 0 };
          const started = performance.now();
          const tick = () => {
            if (body.getAttribute("d")) {
              const inside = (y: number) => body.isPointInFill(new DOMPoint(x, y));
              let outward = 0;
              let inward = 0;
              for (let d = 0; d <= reach && inside(centre - d); d += step) outward = d;
              for (let d = 0; d <= reach && inside(centre + d); d += step) inward = d;
              if (inside(centre) && outward + inward > best.width) {
                best.width = outward + inward;
                best.outward = outward;
                best.inward = inward;
              }
            }
            if (performance.now() - started < duration * 1000) requestAnimationFrame(tick);
            else resolve(best);
          };
          requestAnimationFrame(tick);
        }),
      seconds,
    );
}

/** What {@link watchIntrusion} saw. */
export interface Intrusion {
  /** Frames in which the swell was on the edge at all. */
  framesDrawn: number;
  /** Deepest the swell reached into the box, in flow px (0 = never touched it). */
  deepest: number;
}

/**
 * Watches the wave on one edge for `seconds` and reports how deep its
 * swell ever reached into the box of `boxSelector` (a node's body, or a
 * ring's rectangle) — used to prove the wave is not drawn on a stretch of
 * an edge that lies underneath a node.
 */
export async function watchIntrusion(
  page: Page,
  edgeId: string,
  boxSelector: string,
  seconds: number,
): Promise<Intrusion> {
  return getEditorFrame(page)
    .locator(`.react-flow__edge[data-id="${edgeId}"] [data-wave-layer="body"]`)
    .evaluate(
      (body, { selector, duration }) =>
        new Promise<{ framesDrawn: number; deepest: number }>((resolve) => {
          const viewport = document.querySelector(".react-flow__viewport");
          const zoom = viewport ? new DOMMatrixReadOnly(getComputedStyle(viewport).transform).a : 1;
          const seen = { framesDrawn: 0, deepest: 0 };
          const started = performance.now();
          const tick = () => {
            const box = document.querySelector(selector)?.getBoundingClientRect();
            if (box && body.getAttribute("d")) {
              const swell = body.getBoundingClientRect();
              // How far the swell would have to back out through each side
              // of the box; the smallest is how deep it really is inside.
              const depth = Math.min(
                swell.right - box.left,
                box.right - swell.left,
                swell.bottom - box.top,
                box.bottom - swell.top,
              );
              seen.framesDrawn += 1;
              seen.deepest = Math.max(seen.deepest, depth / zoom);
            }
            if (performance.now() - started < duration * 1000) requestAnimationFrame(tick);
            else resolve(seen);
          };
          requestAnimationFrame(tick);
        }),
      { selector: boxSelector, duration: seconds },
    );
}

/** Which side of its ring a point sits on (within {@link JOIN_TOLERANCE_PX}). */
export async function ringSideOf(page: Page, nodeId: string, point: Point): Promise<Side | null> {
  return getEditorFrame(page)
    .locator(`.react-flow__node[data-id="${nodeId}"] svg[data-status-ring] rect`)
    .first()
    .evaluate(
      (rect, { target, tolerance }) => {
        const viewport = document.querySelector(".react-flow__viewport");
        const zoom = viewport ? new DOMMatrixReadOnly(getComputedStyle(viewport).transform).a : 1;
        const box = rect.getBoundingClientRect();
        const sides = {
          left: Math.abs(target.x - box.left / zoom),
          right: Math.abs(target.x - box.right / zoom),
          top: Math.abs(target.y - box.top / zoom),
          bottom: Math.abs(target.y - box.bottom / zoom),
        };
        const [side, distance] = Object.entries(sides).sort((a, b) => a[1] - b[1])[0];
        return distance <= tolerance ? (side as "left" | "right" | "top" | "bottom") : null;
      },
      { target: point, tolerance: JOIN_TOLERANCE_PX },
    );
}

/**
 * Perceived brightness (0 black – 1 white) of the colour a wave layer is
 * filled with, read by painting it — so it works whatever notation the
 * browser reports the computed colour in.
 */
export async function layerBrightness(
  page: Page,
  on: WaveSegment["on"],
  id: string,
  layer: "halo" | "body" | "core",
): Promise<number> {
  const owner = on === "edge" ? ".react-flow__edge" : ".react-flow__node";
  return getEditorFrame(page)
    .locator(`${owner}[data-id="${id}"] [data-wave-layer="${layer}"]`)
    .first()
    .evaluate((path) => {
      const context = document.createElement("canvas").getContext("2d")!;
      context.fillStyle = getComputedStyle(path).fill;
      context.fillRect(0, 0, 1, 1);
      const [red, green, blue] = context.getImageData(0, 0, 1, 1).data;
      return (0.2126 * red + 0.7152 * green + 0.0722 * blue) / 255;
    });
}
