import { describe, expect, it } from "vitest";
import { chooseAnchorPlacement, fitRectInside } from "../anchor-placement";

describe("fitRectInside", () => {
  const BOUNDS = { left: 0, top: 0, right: 1000, bottom: 700 };
  const box = (left: number, top: number, width = 300, height = 200) => ({
    left,
    top,
    width,
    height,
  });

  it("leaves a box that is already inside alone", () => {
    expect(fitRectInside(box(100, 100), BOUNDS, 8)).toEqual({ dx: 0, dy: 0 });
  });

  it("pulls a box down that pokes out of the top", () => {
    expect(fitRectInside(box(100, -260), BOUNDS, 8)).toEqual({ dx: 0, dy: 268 });
  });

  it("pulls a box back in on every side, by the least distance", () => {
    expect(fitRectInside(box(-50, 600), BOUNDS, 8)).toEqual({ dx: 58, dy: -108 });
    expect(fitRectInside(box(900, 10), BOUNDS, 8)).toEqual({ dx: -208, dy: 0 });
  });

  it("keeps the leading (top/left) edge inside when the box is too big to fit", () => {
    expect(fitRectInside(box(-100, -100, 2000, 2000), BOUNDS, 8)).toEqual({ dx: 108, dy: 108 });
  });
});

const CONTAINER = { width: 1200, height: 800 };
const OPTIONS = { panelWidth: 320, offset: 12 };
/** A 200×80 node box whose top-left corner sits at (x, y). */
const node = (x: number, y: number) => ({ x, y, width: 200, height: 80 });

describe("chooseAnchorPlacement", () => {
  describe("side", () => {
    it("opens below a node near the top of the canvas", () => {
      expect(chooseAnchorPlacement(node(500, 40), CONTAINER, OPTIONS).side).toBe("bottom");
    });

    it("flips above a node near the bottom of the canvas", () => {
      expect(chooseAnchorPlacement(node(500, 680), CONTAINER, OPTIONS).side).toBe("top");
    });

    it("stays below whenever a full-height panel fits there, even with more room above", () => {
      const tall = { width: 1200, height: 2000 };
      // 1000px above, ~900px below — both can hold the 480px cap.
      expect(chooseAnchorPlacement(node(500, 1000), tall, OPTIONS).side).toBe("bottom");
    });

    it("picks the roomier side when neither holds a full-height panel", () => {
      const short = { width: 1200, height: 600 };
      // 160 above vs 320 below → below.
      expect(chooseAnchorPlacement(node(500, 180), short, OPTIONS).side).toBe("bottom");
      // 348 above vs 132 below → above.
      expect(chooseAnchorPlacement(node(500, 368), short, OPTIONS).side).toBe("top");
    });
  });

  describe("height budget", () => {
    it("is capped at maxHeight when there is plenty of room", () => {
      expect(chooseAnchorPlacement(node(500, 40), CONTAINER, OPTIONS).maxHeight).toBe(480);
    });

    it("shrinks to the room left on the chosen side so the footer stays on screen", () => {
      const short = { width: 1200, height: 600 };
      // below: 600 - (180 + 80) - 12 - 8 = 320
      expect(chooseAnchorPlacement(node(500, 180), short, OPTIONS).maxHeight).toBe(320);
    });

    it("never drops below minHeight", () => {
      const tiny = { width: 1200, height: 200 };
      expect(chooseAnchorPlacement(node(500, 60), tiny, OPTIONS).maxHeight).toBe(160);
    });

    it("honours custom min/max bounds", () => {
      const placement = chooseAnchorPlacement(node(500, 40), CONTAINER, {
        ...OPTIONS,
        maxHeight: 300,
        minHeight: 100,
      });
      expect(placement.maxHeight).toBe(300);
    });
  });

  describe("align", () => {
    it("centres on the anchor when a centred panel fits", () => {
      expect(chooseAnchorPlacement(node(500, 40), CONTAINER, OPTIONS).align).toBe("center");
    });

    it("hugs the start edge for an anchor near the left of the canvas", () => {
      expect(chooseAnchorPlacement(node(0, 40), CONTAINER, OPTIONS).align).toBe("start");
    });

    it("hugs the end edge for an anchor near the right of the canvas", () => {
      expect(chooseAnchorPlacement(node(1000, 40), CONTAINER, OPTIONS).align).toBe("end");
    });

    it("treats a zero-size anchor (an edge midpoint) as a point", () => {
      const point = { x: 600, y: 300, width: 0, height: 0 };
      expect(chooseAnchorPlacement(point, CONTAINER, OPTIONS)).toEqual({
        side: "bottom",
        align: "center",
        maxHeight: 480,
      });
    });
  });
});
