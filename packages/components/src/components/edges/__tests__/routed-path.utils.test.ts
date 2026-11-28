import { describe, expect, it } from "vitest";
import type { EdgeRoutingData, ElkEdgeSection } from "com.db.tws.xsight.flow.api";
import { routedLength, routedMidpoint, sectionsToPath } from "../routed-path.utils";

const at = (x: number, y: number) => ({ x, y });

const section = (
  startPoint: { x: number; y: number },
  bendPoints: { x: number; y: number }[],
  endPoint: { x: number; y: number },
): ElkEdgeSection => ({ startPoint, bendPoints, endPoint }) as ElkEdgeSection;

describe("sectionsToPath", () => {
  it("is null for a route with no sections", () => {
    expect(sectionsToPath("ORTHOGONAL", [])).toBeNull();
  });

  it("draws the corners of an orthogonal route as straight lines", () => {
    expect(
      sectionsToPath("ORTHOGONAL", [section(at(0, 0), [at(50, 0), at(50, 40)], at(90, 40))]),
    ).toBe("M 0 0 L 50 0 L 50 40 L 90 40");
  });

  it("continues later sections with a line instead of a new subpath", () => {
    expect(
      sectionsToPath("POLYLINE", [
        section(at(0, 0), [], at(10, 0)),
        section(at(10, 5), [], at(20, 5)),
      ]),
    ).toBe("M 0 0 L 10 0 L 10 5 L 20 5");
  });
});

describe("routedMidpoint", () => {
  it("returns the midpoint of a single straight section", () => {
    expect(routedMidpoint([section(at(0, 0), [], at(100, 0))])).toEqual(at(50, 0));
  });

  it("lands on the corner of an L-shaped route at half its arc length", () => {
    // two legs of length 100 → half-length (100) falls exactly on the bend
    expect(routedMidpoint([section(at(0, 0), [at(100, 0)], at(100, 100))])).toEqual(at(100, 0));
  });

  it("walks across multiple sections as one continuous polyline", () => {
    expect(
      routedMidpoint([section(at(0, 0), [], at(100, 0)), section(at(100, 0), [], at(200, 0))]),
    ).toEqual(at(100, 0));
  });

  it("is robust to a zero-length route", () => {
    expect(routedMidpoint([section(at(5, 5), [], at(5, 5))])).toEqual(at(5, 5));
  });

  it("is the origin for a route with no sections", () => {
    expect(routedMidpoint([])).toEqual(at(0, 0));
  });
});

describe("routedLength", () => {
  describe("straight-line routing (ORTHOGONAL, POLYLINE)", () => {
    it("measures a single straight section", () => {
      expect(
        routedLength({ mode: "ORTHOGONAL", sections: [section(at(0, 0), [], at(100, 0))] }),
      ).toBe(100);
    });

    it("adds up every leg between bend points", () => {
      expect(
        routedLength({
          mode: "ORTHOGONAL",
          sections: [section(at(0, 0), [at(100, 0), at(100, 50)], at(160, 50))],
        }),
      ).toBe(210);
    });

    it("measures a diagonal leg", () => {
      expect(
        routedLength({ mode: "POLYLINE", sections: [section(at(0, 0), [], at(30, 40))] }),
      ).toBe(50);
    });

    it("measures a section that has no bend points at all", () => {
      const noBends = { startPoint: at(0, 0), endPoint: at(0, 70) } as ElkEdgeSection;
      expect(routedLength({ mode: "ORTHOGONAL", sections: [noBends] })).toBe(70);
    });

    it("includes the straight join between two sections", () => {
      // The path draws an `L` from one section's end to the next one's start.
      expect(
        routedLength({
          mode: "ORTHOGONAL",
          sections: [section(at(0, 0), [], at(100, 0)), section(at(100, 20), [], at(200, 20))],
        }),
      ).toBe(220);
    });

    it("is zero for a route with no sections", () => {
      expect(routedLength({ mode: "ORTHOGONAL", sections: [] })).toBe(0);
    });
  });

  describe("SPLINES routing — measured along the curve that is drawn", () => {
    const spline = (...sections: ElkEdgeSection[]): EdgeRoutingData => ({
      mode: "SPLINES",
      sections,
    });

    it("measures a section with no control points as a straight line", () => {
      expect(routedLength(spline(section(at(0, 0), [], at(100, 0))))).toBeCloseTo(100, 6);
    });

    it("measures a quadratic (one control point) along the curve", () => {
      // Control point on the chord: the curve is the chord itself.
      expect(routedLength(spline(section(at(0, 0), [at(50, 0)], at(100, 0))))).toBeCloseTo(100, 6);
    });

    it("measures a cubic (two control points) whose controls lie on the chord as the chord", () => {
      expect(
        routedLength(spline(section(at(0, 0), [at(30, 0), at(70, 0)], at(100, 0)))),
      ).toBeCloseTo(100, 6);
    });

    it("measures a full cubic followed by its closing line", () => {
      // Three bend points: controls, then an anchor at (100, 0); the rest is a line to the end.
      expect(
        routedLength(spline(section(at(0, 0), [at(30, 0), at(70, 0), at(100, 0)], at(200, 0)))),
      ).toBeCloseTo(200, 6);
    });

    it("chains cubics anchor to anchor", () => {
      // Five bend points: one full cubic to (100, 0), then a closing cubic to the end.
      expect(
        routedLength(
          spline(
            section(
              at(0, 0),
              [at(30, 0), at(70, 0), at(100, 0), at(130, 0), at(170, 0)],
              at(200, 0),
            ),
          ),
        ),
      ).toBeCloseTo(200, 6);
    });

    it("follows a real curve, not the straight line between its ends", () => {
      // The standard cubic for a quarter circle of radius 100.
      const quarter = section(at(100, 0), [at(100, 55.228), at(55.228, 100)], at(0, 100));
      const length = routedLength(spline(quarter));
      expect(length).toBeGreaterThan(Math.hypot(100, 100));
      expect(Math.abs(length - (Math.PI * 100) / 2)).toBeLessThan(1);
    });

    it("joins spline sections with a straight line too", () => {
      expect(
        routedLength(spline(section(at(0, 0), [], at(50, 0)), section(at(50, 10), [], at(50, 60)))),
      ).toBeCloseTo(110, 6);
    });
  });
});
