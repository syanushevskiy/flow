import { describe, expect, it } from "vitest";
import { WAVE_TRACK_STEP } from "../wave.constants";
import {
  measureTrack,
  trackDirection,
  trackPoint,
  type Point,
  type WaveTrack,
} from "../wave-track.utils";

/**
 * Stands in for an SVG path the browser can measure: a polyline through
 * `corners`, with the two geometry methods `measureTrack` relies on.
 */
function fakePath(corners: Point[]): SVGPathElement {
  const legs = corners.slice(1).map((to, i) => {
    const from = corners[i];
    return { from, to, length: Math.hypot(to.x - from.x, to.y - from.y) };
  });
  const total = legs.reduce((sum, leg) => sum + leg.length, 0);
  return {
    getTotalLength: () => total,
    getPointAtLength: (distance: number) => {
      let remaining = Math.min(Math.max(distance, 0), total);
      for (const leg of legs) {
        if (remaining <= leg.length || leg === legs[legs.length - 1]) {
          const t = leg.length === 0 ? 0 : remaining / leg.length;
          return {
            x: leg.from.x + (leg.to.x - leg.from.x) * t,
            y: leg.from.y + (leg.to.y - leg.from.y) * t,
          };
        }
        remaining -= leg.length;
      }
      return corners[0];
    },
  } as unknown as SVGPathElement;
}

/** A straight line from the origin `length` px to the right. */
const horizontal = (length: number) =>
  fakePath([
    { x: 0, y: 0 },
    { x: length, y: 0 },
  ]);

/** A straight line from the origin `length` px down. */
const vertical = (length: number) =>
  fakePath([
    { x: 0, y: 0 },
    { x: 0, y: length },
  ]);

describe("measureTrack", () => {
  it("returns null where the browser cannot measure paths (jsdom)", () => {
    expect(measureTrack({} as SVGPathElement)).toBeNull();
  });

  it("returns null for a path with no length", () => {
    expect(measureTrack(horizontal(0))).toBeNull();
  });

  it("measures the line into evenly spaced points from its start to its end", () => {
    const track = measureTrack(horizontal(100))!;
    expect(track.length).toBe(100);
    expect(track.step).toBeLessThanOrEqual(WAVE_TRACK_STEP);
    expect(track.points[0]).toEqual({ x: 0, y: 0 });
    expect(track.points[track.points.length - 1]).toEqual({ x: 100, y: 0 });
    expect((track.points.length - 1) * track.step).toBeCloseTo(100, 6);
  });

  it("measures a line shorter than one step as a single stretch", () => {
    const track = measureTrack(horizontal(1))!;
    expect(track.points).toHaveLength(2);
    expect(track.length).toBe(1);
  });

  describe("cut back to its visible ends", () => {
    it("drops the stretch before the handle the edge really leaves from", () => {
      // The line starts 30 px above where it becomes visible.
      const track = measureTrack(vertical(300), { from: { x: 0, y: 30 } })!;
      expect(track.points[0].y).toBeCloseTo(30, 6);
      expect(track.length).toBeCloseTo(270, 6);
    });

    it("drops the stretch after the handle the edge really arrives at", () => {
      const track = measureTrack(vertical(300), { to: { x: 0, y: 280 } })!;
      expect(track.points[track.points.length - 1].y).toBeCloseTo(280, 6);
      expect(track.length).toBeCloseTo(280, 6);
    });

    it("cuts both ends at once", () => {
      const track = measureTrack(vertical(300), {
        from: { x: 0, y: 20 },
        to: { x: 0, y: 290 },
      })!;
      expect(track.points[0].y).toBeCloseTo(20, 6);
      expect(track.points[track.points.length - 1].y).toBeCloseTo(290, 6);
    });

    it("cuts nothing for a handle that sits beside the line's end, not along it", () => {
      // The edge arrives horizontally; its handle is 15 px below the end point.
      const track = measureTrack(horizontal(200), {
        from: { x: 0, y: 15 },
        to: { x: 200, y: 15 },
      })!;
      expect(track.length).toBe(200);
    });

    it("cuts nothing for a handle that lies before the line starts or past its end", () => {
      const track = measureTrack(vertical(200), {
        from: { x: 0, y: -40 },
        to: { x: 0, y: 260 },
      })!;
      expect(track.length).toBe(200);
    });

    it("never cuts more than a third from one end, however far the handle is", () => {
      const track = measureTrack(vertical(300), {
        from: { x: 0, y: 290 },
        to: { x: 0, y: 10 },
      })!;
      expect(track.points[0].y).toBeCloseTo(100, 0);
      expect(track.points[track.points.length - 1].y).toBeCloseTo(200, 0);
      expect(track.length).toBeGreaterThan(90);
    });

    it("cuts nothing on a line whose direction cannot be told (its first points coincide)", () => {
      const knot = {
        getTotalLength: () => 60,
        getPointAtLength: () => ({ x: 7, y: 7 }),
      } as unknown as SVGPathElement;
      const track = measureTrack(knot, { from: { x: 50, y: 50 }, to: { x: 0, y: 0 } })!;
      expect(track.length).toBe(60);
    });

    it("leaves a line too short to cut alone", () => {
      const track = measureTrack(horizontal(1), { from: { x: 0.9, y: 0 } })!;
      expect(track.points).toHaveLength(2);
    });
  });
});

describe("trackPoint", () => {
  const track: WaveTrack = {
    length: 20,
    step: 10,
    points: [
      { x: 0, y: 0 },
      { x: 10, y: 0 },
      { x: 10, y: 10 },
    ],
  };

  it("returns a measured point exactly", () => {
    expect(trackPoint(track, 10)).toEqual({ x: 10, y: 0 });
  });

  it("interpolates between measured points", () => {
    expect(trackPoint(track, 5)).toEqual({ x: 5, y: 0 });
    expect(trackPoint(track, 15)).toEqual({ x: 10, y: 5 });
  });

  it("clamps to the two ends of the track", () => {
    expect(trackPoint(track, -3)).toEqual({ x: 0, y: 0 });
    expect(trackPoint(track, 99)).toEqual({ x: 10, y: 10 });
  });
});

describe("trackDirection", () => {
  const corner: WaveTrack = {
    length: 20,
    step: 10,
    points: [
      { x: 0, y: 0 },
      { x: 10, y: 0 },
      { x: 10, y: 10 },
    ],
  };

  it("points along the track on a straight stretch", () => {
    expect(trackDirection(corner, 0)).toEqual({ x: 1, y: 0 });
    expect(trackDirection(corner, 20)).toEqual({ x: 0, y: 1 });
  });

  it("turns smoothly through a corner instead of snapping", () => {
    const direction = trackDirection(corner, 10);
    expect(direction.x).toBeCloseTo(Math.SQRT1_2, 6);
    expect(direction.y).toBeCloseTo(Math.SQRT1_2, 6);
  });

  it("is always a unit vector", () => {
    for (const at of [0, 4, 10, 13, 20]) {
      const { x, y } = trackDirection(corner, at);
      expect(Math.hypot(x, y)).toBeCloseTo(1, 6);
    }
  });

  it("falls back to pointing right on a track that goes nowhere", () => {
    const still: WaveTrack = {
      length: 0,
      step: 1,
      points: [
        { x: 5, y: 5 },
        { x: 5, y: 5 },
      ],
    };
    expect(trackDirection(still, 0)).toEqual({ x: 1, y: 0 });
  });
});
