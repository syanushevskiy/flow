import { describe, expect, it } from "vitest";
import { computeAutoFitViewport } from "../compute-viewport";
import type { FixedLayoutNode } from "com.db.tws.xsight.flow.api";

const node = (id: string, x: number, y: number): FixedLayoutNode => ({
  id,
  type: "regular",
  position: { x, y },
  data: {},
});

describe("computeAutoFitViewport", () => {
  it("returns identity viewport for an empty graph", () => {
    expect(computeAutoFitViewport([])).toEqual({ x: 0, y: 0, zoom: 1 });
  });

  it("returns zoom=1 when content fits inside default canvas", () => {
    const vp = computeAutoFitViewport([node("a", 0, 0)]);
    expect(vp.zoom).toBe(1);
    expect(vp.x).toBeGreaterThan(0);
    expect(vp.y).toBeGreaterThan(0);
  });

  it("shrinks zoom below 1 when content overflows horizontally", () => {
    const nodes = [node("a", 0, 0), node("b", 5000, 0)];
    const vp = computeAutoFitViewport(nodes);
    expect(vp.zoom).toBeLessThan(1);
  });

  it("shrinks zoom below 1 when content overflows vertically", () => {
    const nodes = [node("a", 0, 0), node("b", 0, 5000)];
    const vp = computeAutoFitViewport(nodes);
    expect(vp.zoom).toBeLessThan(1);
  });

  it("returns finite coordinates for negative-positioned nodes", () => {
    const vp = computeAutoFitViewport([node("a", -500, -500)]);
    expect(Number.isFinite(vp.x)).toBe(true);
    expect(Number.isFinite(vp.y)).toBe(true);
    expect(Number.isFinite(vp.zoom)).toBe(true);
  });
});
