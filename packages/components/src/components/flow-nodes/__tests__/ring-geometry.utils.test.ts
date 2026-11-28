import { describe, expect, it } from "vitest";
import { NODE_SIDE_PORT_OFFSET } from "com.db.tws.xsight.flow.core";
import {
  RING_GAP,
  RING_STROKE,
  bodyTransitLength,
  ringBox,
  ringLapLength,
  ringTransitLength,
  ringWaveLengths,
  ringWavePaths,
} from "../ring-geometry.utils";

/** A node whose body content is 100 px tall — 102 px with its 1 px border. */
const HEIGHT = 100;

describe("ringBox", () => {
  describe("inset — the ring lies on the node's border", () => {
    const box = ringBox(HEIGHT, "inset");

    it("is as big as the node itself: 240 px wide, the body plus its border tall", () => {
      expect(box.svgWidth).toBe(240);
      expect(box.svgHeight).toBe(102);
    });

    it("reaches back over the body's own border, so its edge is the node's edge", () => {
      // Placed from the padding box, which starts inside the 1 px border.
      expect(box.top).toBe(-1);
      expect(box.left).toBe(-1);
    });

    it("centres the ring line one pixel inside the node's edge on every side", () => {
      expect(box.rect).toEqual({ x: 1, y: 1, width: 238, height: 100, radius: 8 });
      // Same margin left and right: it used to hang 2 px past the right edge.
      expect(box.svgWidth - (box.rect.x + box.rect.width)).toBe(box.rect.x);
      expect(box.svgHeight - (box.rect.y + box.rect.height)).toBe(box.rect.y);
    });

    it("puts the port line where the layout attaches edges, below the node's top edge", () => {
      // The <svg>'s top is the node's top edge for an inset ring.
      expect(box.portY).toBe(NODE_SIDE_PORT_OFFSET);
    });
  });

  describe("outer — the ring stands clear of the node", () => {
    const box = ringBox(HEIGHT, "outer");

    it("reaches the gap plus half the stroke past the node's edge on every side", () => {
      const reach = RING_GAP + RING_STROKE / 2;
      expect(box.top).toBe(-(reach + 1));
      expect(box.left).toBe(-(reach + 1));
      expect(box.svgWidth).toBe(240 + 2 * reach);
      expect(box.svgHeight).toBe(HEIGHT + 2 + 2 * reach);
    });

    it("rounds its corners by the body's radius plus the gap", () => {
      expect(box.rect).toEqual({ x: 1, y: 1, width: 280, height: 142, radius: 28 });
    });

    it("keeps the port line the same distance below the node's top edge", () => {
      // The node's top edge is 21 px down the <svg>: the 22 px offset less its 1 px border.
      expect(box.portY).toBe(21 + NODE_SIDE_PORT_OFFSET);
    });
  });

  describe("a node whose border is not the plain 1 px", () => {
    /** An initiation node: a 4 px accent down its left side. */
    const accent = { top: 1, right: 1, bottom: 1, left: 4 };
    /** A subflow node: 2 px all round. */
    const thick = { top: 2, right: 2, bottom: 2, left: 2 };

    it("keeps an inset ring exactly on the node's outer edge, left and right alike", () => {
      const box = ringBox(HEIGHT, "inset", accent);
      // 4 px back over the accent: the <svg> starts at the node's outer left edge…
      expect(box.left).toBe(-4);
      expect(box.top).toBe(-1);
      // …and is exactly as wide as the node, so it ends at its outer right edge.
      expect(box.svgWidth).toBe(240);
      expect(box.rect).toEqual(ringBox(HEIGHT, "inset").rect);
    });

    it("grows with a thicker border top and bottom", () => {
      const box = ringBox(HEIGHT, "inset", thick);
      expect(box.top).toBe(-2);
      expect(box.left).toBe(-2);
      expect(box.svgHeight).toBe(HEIGHT + 4);
      expect(box.rect.height).toBe(HEIGHT + 2);
    });

    it("keeps an outer ring the same gap clear of the node on every side", () => {
      const reach = RING_GAP + RING_STROKE / 2;
      const box = ringBox(HEIGHT, "outer", accent);
      expect(box.left).toBe(-(reach + 4));
      expect(box.top).toBe(-(reach + 1));
      expect(box.svgWidth).toBe(240 + 2 * reach);
    });

    it("leaves the port line where the layout attaches edges", () => {
      expect(ringBox(HEIGHT, "inset", thick).portY).toBe(NODE_SIDE_PORT_OFFSET);
    });
  });

  describe("a node too short for the port line", () => {
    it("holds the port line on the straight part of the side, above the bottom corner", () => {
      const box = ringBox(20, "inset");
      expect(box.portY).toBe(box.rect.y + box.rect.height - box.rect.radius);
    });

    it("never lets the port line climb into the top corner", () => {
      const box = ringBox(4, "inset");
      expect(box.portY).toBe(box.rect.y + box.rect.radius);
    });
  });
});

describe("ringWavePaths", () => {
  const box = ringBox(HEIGHT, "inset");

  describe("in a horizontal layout", () => {
    const { transit, loop } = ringWavePaths(box, "horizontal");

    it("crosses from the left side to the right side, over the top, on the port line", () => {
      expect(transit).toBe("M 1 40 L 1 9 A 8 8 0 0 1 9 1 L 231 1 A 8 8 0 0 1 239 9 L 239 40");
    });

    it("laps on round the bottom and back to where it entered", () => {
      expect(loop).toBe(`${transit} L 239 93 A 8 8 0 0 1 231 101 L 9 101 A 8 8 0 0 1 1 93 L 1 40`);
    });
  });

  describe("in a vertical layout", () => {
    const { transit, loop } = ringWavePaths(box, "vertical");

    it("crosses from the middle of the top to the middle of the bottom, down the right side", () => {
      expect(transit).toBe(
        "M 120 1 L 231 1 A 8 8 0 0 1 239 9 L 239 93 A 8 8 0 0 1 231 101 L 120 101",
      );
    });

    it("laps on up the left side and back to where it entered", () => {
      expect(loop).toBe(`${transit} L 9 101 A 8 8 0 0 1 1 93 L 1 9 A 8 8 0 0 1 9 1 L 120 1`);
    });
  });

  it("always turns clockwise, whichever way the layout runs", () => {
    // Sweep flag 1 on every arc.
    for (const orientation of ["horizontal", "vertical"] as const) {
      const arcs = ringWavePaths(box, orientation).loop.match(/A \d+ \d+ 0 0 (\d)/g) ?? [];
      expect(arcs).toHaveLength(4);
      expect(arcs.every((arc) => arc.endsWith("1"))).toBe(true);
    }
  });

  it("starts the lap where the crossing starts, so an arriving wave carries on into it", () => {
    for (const orientation of ["horizontal", "vertical"] as const) {
      const { transit, loop } = ringWavePaths(ringBox(HEIGHT, "outer"), orientation);
      expect(loop.startsWith(transit)).toBe(true);
    }
  });
});

describe("ring lengths", () => {
  const box = ringBox(HEIGHT, "inset");

  it("measures a lap as the rectangle's sides with rounded corners", () => {
    // 2 × (238 + 100) straight, less 8 corner cut-offs of 8 px, plus a full circle of radius 8.
    expect(ringLapLength(box.rect)).toBeCloseTo(676 - 64 + 2 * Math.PI * 8, 6);
  });

  it("measures a vertical crossing as exactly half a lap", () => {
    expect(ringTransitLength(box, "vertical")).toBeCloseTo(ringLapLength(box.rect) / 2, 6);
  });

  it("measures a horizontal crossing as the stretch above the port line", () => {
    // Up 31 px of side, round a corner, 222 px of top, round a corner, down 31 px.
    expect(ringTransitLength(box, "horizontal")).toBeCloseTo(31 + 222 + 31 + Math.PI * 8, 6);
  });

  it("makes a horizontal crossing shorter than half a lap on a node taller than the layout assumes", () => {
    expect(ringTransitLength(box, "horizontal")).toBeLessThan(ringLapLength(box.rect) / 2);
  });

  it("bundles the crossing and the lap for a node of a given on-screen height and ring style", () => {
    // On screen the body is its content plus the 1 px border top and bottom.
    const onScreen = HEIGHT + 2;
    expect(ringWaveLengths(onScreen, "inset", "horizontal")).toEqual({
      transit: ringTransitLength(box, "horizontal"),
      lap: ringLapLength(box.rect),
    });
    const outer = ringBox(HEIGHT, "outer");
    expect(ringWaveLengths(onScreen, "outer", "vertical")).toEqual({
      transit: ringTransitLength(outer, "vertical"),
      lap: ringLapLength(outer.rect),
    });
  });

  it("measures the lap of the ring that is really drawn round a node of that height", () => {
    // An inset ring's line runs 1 px inside a 240 × 102 px node: 238 × 100.
    expect(ringWaveLengths(102, "inset", "vertical").lap).toBeCloseTo(
      2 * (238 + 100) - 64 + 2 * Math.PI * 8,
      6,
    );
  });
});

describe("bodyTransitLength", () => {
  it("is the node's width in a horizontal layout", () => {
    expect(bodyTransitLength(95, "horizontal")).toBe(240);
  });

  it("is the node's height in a vertical layout", () => {
    expect(bodyTransitLength(95, "vertical")).toBe(95);
  });
});
