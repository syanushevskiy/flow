import { describe, expect, it } from "vitest";
import { Position } from "@xyflow/react";
import type { EdgeRoutingData, ElkEdgeSection } from "com.db.tws.xsight.flow.api";
import { useElkRoutedPath, routedMidpoint } from "../use-elk-routed-path";

// React Flow handle coords are slightly different from ELK port coords
// (handle DOM has width; centre sits a few pixels inside the port). These
// bezier params are used only for the fallback path (no routing data).
const bezierParams = {
  sourceX: 200,
  sourceY: 50,
  sourcePosition: Position.Right,
  targetX: 400,
  targetY: 50,
  targetPosition: Position.Left,
};

describe("useElkRoutedPath", () => {
  it("falls back to bezier when routing is absent", () => {
    const { edgePath } = useElkRoutedPath(bezierParams);
    expect(edgePath.startsWith("M")).toBe(true);
    // React Flow's bezier emits a single cubic C command.
    expect(edgePath).toMatch(/C/);
  });

  it("ORTHOGONAL uses ELK's startPoint/endPoint and bend points as-is — strictly 90°", () => {
    const routing: EdgeRoutingData = {
      mode: "ORTHOGONAL",
      sections: [
        {
          startPoint: { x: 240, y: 60 },
          endPoint: { x: 440, y: 120 },
          bendPoints: [
            { x: 340, y: 60 },
            { x: 340, y: 120 },
          ],
        },
      ],
    };
    // Handle coords differ from ELK by a few pixels (DOM centre offset).
    // Output must ignore the handle drift and follow ELK exactly so the
    // path lands on the ring perimeter (= ELK port position).
    const { edgePath } = useElkRoutedPath({
      ...bezierParams,
      sourceX: 237,
      sourceY: 60,
      targetX: 437,
      targetY: 120,
      routing,
    });
    expect(edgePath).toBe("M 240 60 L 340 60 L 340 120 L 440 120");
  });

  it("POLYLINE uses ELK's points as-is — diagonals allowed by mode", () => {
    const routing: EdgeRoutingData = {
      mode: "POLYLINE",
      sections: [
        {
          startPoint: { x: 240, y: 60 },
          endPoint: { x: 440, y: 120 },
          bendPoints: [{ x: 340, y: 90 }],
        },
      ],
    };
    const { edgePath } = useElkRoutedPath({ ...bezierParams, routing });
    expect(edgePath).toBe("M 240 60 L 340 90 L 440 120");
  });

  it("SPLINES emits M start C ctrl ctrl ctrl with control points in groups of 3", () => {
    const routing: EdgeRoutingData = {
      mode: "SPLINES",
      sections: [
        {
          startPoint: { x: 200, y: 50 },
          endPoint: { x: 500, y: 50 },
          bendPoints: [
            { x: 250, y: 50 },
            { x: 300, y: 100 },
            { x: 350, y: 100 },
            { x: 400, y: 100 },
            { x: 450, y: 100 },
          ],
        },
      ],
    };
    const { edgePath } = useElkRoutedPath({ ...bezierParams, routing });
    expect(edgePath).toBe("M 200 50 C 250 50, 300 100, 350 100 C 400 100, 450 100, 500 50");
  });

  it("SPLINES with no bend points emits L to endPoint", () => {
    const routing: EdgeRoutingData = {
      mode: "SPLINES",
      sections: [
        {
          startPoint: { x: 200, y: 50 },
          endPoint: { x: 400, y: 50 },
          bendPoints: [],
        },
      ],
    };
    const { edgePath } = useElkRoutedPath({ ...bezierParams, routing });
    expect(edgePath).toBe("M 200 50 L 400 50");
  });

  it("joins multi-section SPLINES output continuously (M only on first section)", () => {
    // Two SPLINES sub-paths, each one full cubic. ELK can split skip-edges
    // through dummy junctions; the rendered SVG must stay one continuous
    // subpath (only the first section emits M; subsequent ones start
    // with L so the pen draws/stays put rather than jumping).
    const routing: EdgeRoutingData = {
      mode: "SPLINES",
      sections: [
        {
          startPoint: { x: 0, y: 0 },
          endPoint: { x: 100, y: 0 },
          bendPoints: [
            { x: 30, y: 0 },
            { x: 70, y: 0 },
          ],
        },
        {
          startPoint: { x: 100, y: 0 },
          endPoint: { x: 200, y: 0 },
          bendPoints: [
            { x: 130, y: 0 },
            { x: 170, y: 0 },
          ],
        },
      ],
    };
    const { edgePath } = useElkRoutedPath({ ...bezierParams, routing });
    expect(edgePath).toBe("M 0 0 C 30 0, 70 0, 100 0 L 100 0 C 130 0, 170 0, 200 0");
  });

  it("joins multi-section ELK output with L (no broken-in-the-middle paths)", () => {
    // ELK can split an edge into multiple sections — e.g. skip-edges that
    // pass through layered-layout dummy nodes. The combined path must
    // remain continuous: only the first section gets M; subsequent
    // sections get L so the pen draws (or stays put) between them.
    const routing: EdgeRoutingData = {
      mode: "ORTHOGONAL",
      sections: [
        {
          startPoint: { x: 200, y: 50 },
          endPoint: { x: 300, y: 50 },
          bendPoints: [],
        },
        {
          startPoint: { x: 300, y: 50 },
          endPoint: { x: 400, y: 50 },
          bendPoints: [],
        },
      ],
    };
    const { edgePath } = useElkRoutedPath({ ...bezierParams, routing });
    // First section M; second section L — even though they happen to
    // meet at (300, 50), the connector is `L` not `M` so the path
    // stays a single subpath rather than two disconnected segments.
    expect(edgePath).toBe("M 200 50 L 300 50 L 300 50 L 400 50");
  });

  it("falls back to bezier when sections array is empty", () => {
    const routing: EdgeRoutingData = { mode: "ORTHOGONAL", sections: [] };
    const { edgePath } = useElkRoutedPath({ ...bezierParams, routing });
    expect(edgePath).toMatch(/C/);
  });

  it("returns a routed label anchor when routing is present", () => {
    const routing: EdgeRoutingData = {
      mode: "ORTHOGONAL",
      sections: [{ startPoint: { x: 0, y: 0 }, endPoint: { x: 100, y: 0 }, bendPoints: [] }],
    };
    const { labelX, labelY } = useElkRoutedPath({ ...bezierParams, routing });
    expect({ x: labelX, y: labelY }).toEqual({ x: 50, y: 0 });
  });
});

const section = (
  startPoint: { x: number; y: number },
  bendPoints: { x: number; y: number }[],
  endPoint: { x: number; y: number },
): ElkEdgeSection => ({ startPoint, bendPoints, endPoint }) as ElkEdgeSection;

describe("routedMidpoint", () => {
  it("returns the midpoint of a single straight section", () => {
    expect(routedMidpoint([section({ x: 0, y: 0 }, [], { x: 100, y: 0 })])).toEqual({
      x: 50,
      y: 0,
    });
  });

  it("lands on the corner of an L-shaped route at half its arc length", () => {
    // two legs of length 100 → half-length (100) falls exactly on the bend
    expect(
      routedMidpoint([section({ x: 0, y: 0 }, [{ x: 100, y: 0 }], { x: 100, y: 100 })]),
    ).toEqual({ x: 100, y: 0 });
  });

  it("walks across multiple sections as one continuous polyline", () => {
    expect(
      routedMidpoint([
        section({ x: 0, y: 0 }, [], { x: 100, y: 0 }),
        section({ x: 100, y: 0 }, [], { x: 200, y: 0 }),
      ]),
    ).toEqual({ x: 100, y: 0 });
  });

  it("is robust to a zero-length route", () => {
    expect(routedMidpoint([section({ x: 5, y: 5 }, [], { x: 5, y: 5 })])).toEqual({ x: 5, y: 5 });
  });
});
