import { describe, expect, it } from "vitest";
import { WAVE_LAYERS, WAVE_PEAK, type WaveLayer } from "../wave.constants";
import { layerWidth, swellAt, swellOutline, swellSpine } from "../wave-shape.utils";
import type { Point, WaveTrack } from "../wave-track.utils";
import type { WaveSpan } from "../wave.utils";

/** A straight track from the origin `length` px to the right, measured every 2 px. */
const straight = (length: number): WaveTrack => ({
  length,
  step: 2,
  points: Array.from({ length: length / 2 + 1 }, (_, i) => ({ x: i * 2, y: 0 })),
});

/** The corner points of an outline produced by `swellOutline`. */
const pointsOf = (outline: string): Point[] =>
  outline
    .replace(/[MZ]/g, "")
    .split("L")
    .map((pair) => pair.trim().split(" ").map(Number))
    .map(([x, y]) => ({ x, y }));

const xs = (outline: string) => pointsOf(outline).map((p) => p.x);
const ys = (outline: string) => pointsOf(outline).map((p) => p.y);

/** The line stays `width` px wide however swollen it is. */
const constant = (width: number) => () => width;

/** One layer's outline for a swell lying at `span` on `track` — spine, then outline. */
const outlineOn = (
  track: WaveTrack,
  span: WaveSpan,
  closed: boolean,
  width: (swell: number) => number,
): string => swellOutline(swellSpine(track, span, closed), width);

describe("swellAt", () => {
  it("is flat at both ends of the swell", () => {
    expect(swellAt(0)).toBe(0);
    expect(swellAt(1)).toBe(0);
  });

  it("is zero outside the swell", () => {
    expect(swellAt(-0.2)).toBe(0);
    expect(swellAt(1.3)).toBe(0);
  });

  it("is fattest at the peak", () => {
    expect(swellAt(WAVE_PEAK)).toBe(1);
  });

  it("rises towards the peak and falls away after it", () => {
    expect(swellAt(WAVE_PEAK / 2)).toBeGreaterThan(swellAt(WAVE_PEAK / 4));
    expect(swellAt(WAVE_PEAK / 2)).toBeLessThan(1);
    const pastPeak = WAVE_PEAK + (1 - WAVE_PEAK) / 2;
    expect(swellAt(pastPeak)).toBeLessThan(1);
    expect(swellAt(pastPeak)).toBeGreaterThan(0);
  });

  it("rises faster at the wavefront than it trails off behind", () => {
    // Equal distances from the peak: the front side has fallen further.
    expect(swellAt(WAVE_PEAK + 0.15)).toBeLessThan(swellAt(WAVE_PEAK - 0.15));
  });
});

describe("layerWidth", () => {
  const layer = (overrides: Partial<WaveLayer> = {}): WaveLayer => ({
    id: "body",
    rest: 1,
    grow: 6,
    taper: 1,
    ...overrides,
  });

  it("is exactly the line's own width where the swell is flat", () => {
    expect(layerWidth(layer(), 2, 0)).toBe(2);
  });

  it("adds the layer's growth at the fattest point", () => {
    expect(layerWidth(layer(), 2, 1)).toBe(8);
  });

  it("starts from nothing for a layer that does not rest on the line", () => {
    expect(layerWidth(layer({ rest: 0, grow: 1.8 }), 2, 0)).toBe(0);
    expect(layerWidth(layer({ rest: 0, grow: 1.8 }), 2, 1)).toBe(1.8);
  });

  it("keeps a tapered layer slimmer than the swell part-way up", () => {
    expect(layerWidth(layer({ taper: 2 }), 2, 0.5)).toBeLessThan(layerWidth(layer(), 2, 0.5));
    expect(layerWidth(layer({ taper: 2 }), 2, 1)).toBe(layerWidth(layer(), 2, 1));
  });

  it("scales what the layer adds with the wave size, never the line itself", () => {
    expect(layerWidth(layer(), 2, 1, 2)).toBe(14);
    expect(layerWidth(layer(), 2, 1, 0.5)).toBe(5);
    expect(layerWidth(layer(), 2, 0, 2)).toBe(2);
  });

  it("makes the designed body about three times the ring line at its peak", () => {
    // A 2 px ring line swelling by 4.2 px.
    const body = WAVE_LAYERS.find((candidate) => candidate.id === "body")!;
    expect(layerWidth(body, 2, 1)).toBeCloseTo(6.2, 6);
  });
});

describe("swellSpine", () => {
  const track = straight(200);

  it("is empty while none of the swell is on the line", () => {
    expect(swellSpine(track, { tail: -0.5, head: 0 }, false)).toEqual([]);
    expect(swellSpine(track, { tail: 1, head: 1.4 }, false)).toEqual([]);
  });

  it("runs from the swell's tail to the wavefront, in the direction of travel", () => {
    const spine = swellSpine(track, { tail: 0.2, head: 0.6 }, false);
    expect(spine[0].centre).toEqual({ x: 40, y: 0 });
    expect(spine[spine.length - 1].centre).toEqual({ x: 120, y: 0 });
    expect(spine.every((station) => station.direction.x === 1 && station.direction.y === 0)).toBe(
      true,
    );
  });

  it("is as thin as the line at both ends and fattest at the peak", () => {
    const spine = swellSpine(track, { tail: 0, head: 1 }, false);
    expect(spine[0].swell).toBe(0);
    expect(spine[spine.length - 1].swell).toBe(0);
    expect(Math.max(...spine.map((station) => station.swell))).toBeGreaterThan(0.99);
  });

  it("stops at the line's end while the swell is only partly on it", () => {
    const entering = swellSpine(track, { tail: -0.3, head: 0.2 }, false);
    expect(entering[0].centre.x).toBe(0);
    // Cut off mid-swell: the first station is already part-way up the swell.
    expect(entering[0].swell).toBeGreaterThan(0);
  });

  it("wraps past the seam of a closed track", () => {
    const spine = swellSpine(track, { tail: 0.9, head: 1.1 }, true);
    expect(spine[0].centre.x).toBeCloseTo(180, 6);
    expect(spine[spine.length - 1].centre.x).toBeCloseTo(20, 6);
  });
});

describe("swellOutline", () => {
  const track = straight(200);

  it("is empty for an empty spine", () => {
    expect(swellOutline([], constant(4))).toBe("");
  });

  it("is empty while the swell has not reached the line", () => {
    expect(outlineOn(track, { tail: -0.5, head: -0.1 }, false, constant(4))).toBe("");
    expect(outlineOn(track, { tail: -0.2, head: 0 }, false, constant(4))).toBe("");
  });

  it("is empty once the swell has left the line", () => {
    expect(outlineOn(track, { tail: 1, head: 1.3 }, false, constant(4))).toBe("");
  });

  it("is one closed shape", () => {
    const outline = outlineOn(track, { tail: 0.2, head: 0.6 }, false, constant(4));
    expect(outline.startsWith("M ")).toBe(true);
    expect(outline.endsWith(" Z")).toBe(true);
    expect(outline.match(/M/g)).toHaveLength(1);
  });

  it("lies on the stretch of the line between its tail and the wavefront", () => {
    const outline = outlineOn(track, { tail: 0.2, head: 0.6 }, false, constant(4));
    // 40 px … 120 px, plus a rounded end of half the width either side.
    expect(Math.min(...xs(outline))).toBeCloseTo(38, 1);
    expect(Math.max(...xs(outline))).toBeCloseTo(122, 1);
  });

  it("steps half the width to either side of the line", () => {
    const outline = outlineOn(track, { tail: 0.2, head: 0.6 }, false, constant(10));
    expect(Math.max(...ys(outline))).toBeCloseTo(5, 2);
    expect(Math.min(...ys(outline))).toBeCloseTo(-5, 2);
  });

  it("is fattest at the swell's peak and as thin as the line at both ends", () => {
    const width = (swell: number) => 2 + 6 * swell;
    const outline = outlineOn(track, { tail: 0, head: 1 }, false, width);
    const points = pointsOf(outline);
    const fattest = points.reduce((best, p) => (Math.abs(p.y) > Math.abs(best.y) ? p : best));
    expect(Math.abs(fattest.y)).toBeCloseTo(4, 1);
    expect(fattest.x).toBeCloseTo(200 * WAVE_PEAK, -1);
    // Right at the tail and at the wavefront: half the 2 px line.
    const atEnds = points.filter((p) => p.x <= 0 || p.x >= 200);
    expect(Math.max(...atEnds.map((p) => Math.abs(p.y)))).toBeLessThanOrEqual(1.01);
  });

  it("draws only the part that is on the line while the swell is still entering", () => {
    const outline = outlineOn(track, { tail: -0.3, head: 0.2 }, false, constant(4));
    expect(Math.max(...xs(outline))).toBeCloseTo(42, 1);
    // Nothing before the line's start beyond the rounded end.
    expect(Math.min(...xs(outline))).toBeGreaterThanOrEqual(-2.01);
  });

  it("draws only the part that is on the line while the swell is draining out", () => {
    const outline = outlineOn(track, { tail: 0.8, head: 1.3 }, false, constant(4));
    expect(Math.min(...xs(outline))).toBeCloseTo(158, 1);
    expect(Math.max(...xs(outline))).toBeLessThanOrEqual(202.01);
  });

  it("keeps the swell's shape while it is cut off: the cut end is as fat as that part of the swell", () => {
    const width = (swell: number) => 2 + 6 * swell;
    // The peak (0.7 along the swell) sits exactly on the line's end.
    const outline = outlineOn(track, { tail: 0.3, head: 0.3 + 0.7 / WAVE_PEAK }, false, width);
    const atTheEnd = pointsOf(outline).filter((p) => Math.abs(p.x - 200) < 0.01);
    expect(Math.max(...atTheEnd.map((p) => Math.abs(p.y)))).toBeCloseTo(4, 1);
  });

  it("wraps past the seam on a closed track instead of being cut off", () => {
    const outline = outlineOn(track, { tail: 0.9, head: 1.1 }, true, constant(4));
    // On both sides of the seam: the end of the lap and the start of the next.
    expect(xs(outline).some((x) => x > 180)).toBe(true);
    expect(xs(outline).some((x) => x < 20)).toBe(true);
  });

  it("wraps a tail that reaches back before the seam on a closed track", () => {
    const outline = outlineOn(track, { tail: -0.1, head: 0.1 }, true, constant(4));
    expect(xs(outline).some((x) => x > 180)).toBe(true);
    expect(xs(outline).some((x) => x < 20)).toBe(true);
  });

  it("draws a very short stretch as a single piece", () => {
    const outline = outlineOn(track, { tail: 0.5, head: 0.505 }, false, constant(4));
    expect(outline).not.toBe("");
    expect(xs(outline).every(Number.isFinite)).toBe(true);
  });
});
