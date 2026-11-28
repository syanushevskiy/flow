/**
 * Geometry of an ELK-routed edge: the SVG path drawn for it, the point
 * its label is anchored at, and its length. Pure functions over ELK's
 * per-edge sections — no React, no DOM.
 */

import type { EdgeRoutingData, ElkEdgeSection, ElkPoint } from "com.db.tws.xsight.flow.api";

type RoutingMode = EdgeRoutingData["mode"];

/**
 * SVG `d` for a routed edge, or `null` when it has no sections.
 *
 * - **ORTHOGONAL / POLYLINE** — bend points are corners; emit `M start L p1 L p2 ... L end`.
 * - **SPLINES** — bend points are cubic Bézier control points emitted in
 *   groups of three; emit `M start C c1 c2 c3 C c4 c5 c6 ...`. ELK leaves
 *   the last anchor implicit (it equals `endPoint`), so for `bendPoints.length`
 *   mod 3 ∈ {0,1,2} we emit `L end`, `Q ... end`, or `C ... end` respectively.
 *
 * Multi-section edges (e.g. skip-edges through layered-layout dummies)
 * stay continuous because only the first section emits `M`; the rest
 * emit `L`.
 */
export const sectionsToPath = (
  mode: RoutingMode,
  sections: readonly ElkEdgeSection[],
): string | null =>
  sections
    .flatMap((section, i) => [
      // First section starts the subpath; the rest continue it.
      `${i === 0 ? "M" : "L"} ${section.startPoint.x} ${section.startPoint.y}`,
      ...sectionBody(mode, section),
    ])
    .join(" ") || null;

/**
 * Approximate on-path midpoint of a routed edge, used to anchor the edge
 * label. Walks the section waypoints (`startPoint`, bend points, `endPoint`)
 * as a polyline and returns the point at half its total length. For SPLINES
 * the bend points include Bézier control points, so the anchor is an
 * approximation that can sit slightly off the drawn curve — acceptable for a
 * label; we deliberately do not measure the live SVG path.
 */
export function routedMidpoint(sections: readonly ElkEdgeSection[]): ElkPoint {
  const points: ElkPoint[] = [];
  sections.forEach((section, i) => {
    // Consecutive sections share an endpoint; only the first contributes its start.
    if (i === 0) points.push(section.startPoint);
    for (const p of section.bendPoints ?? []) points.push(p);
    points.push(section.endPoint);
  });
  return pointAtPolylineFraction(points, 0.5);
}

/**
 * Pixel length of a routed edge, measured along the very path
 * {@link sectionsToPath} draws for it. The progress wave uses it to
 * cross every edge at the same speed. Curves are measured by flattening
 * them, so the result is a close estimate rather than an exact integral —
 * which is all a constant-looking speed needs.
 */
export const routedLength = ({ mode, sections }: EdgeRoutingData): number =>
  sections.reduce(
    (total, section, i) =>
      total +
      // Sections are joined by a straight `L`; usually zero-length.
      (i === 0 ? 0 : distance(sections[i - 1].endPoint, section.startPoint)) +
      (mode === "SPLINES" ? splineLength(section) : polylineLength(waypoints(section))),
    0,
  );

const pointAtPolylineFraction = (points: readonly ElkPoint[], t: number): ElkPoint => {
  if (points.length === 0) return { x: 0, y: 0 };
  const segments = points.slice(1).map((p, i) => ({
    from: points[i],
    to: p,
    length: Math.hypot(p.x - points[i].x, p.y - points[i].y),
  }));
  const total = segments.reduce((sum, s) => sum + s.length, 0);
  if (total === 0) return points[0];

  let remaining = total * t;
  for (const s of segments) {
    if (remaining <= s.length) {
      const f = s.length === 0 ? 0 : remaining / s.length;
      return { x: s.from.x + (s.to.x - s.from.x) * f, y: s.from.y + (s.to.y - s.from.y) * f };
    }
    remaining -= s.length;
  }
  return points[points.length - 1];
};

const waypoints = ({ startPoint, endPoint, bendPoints = [] }: ElkEdgeSection): ElkPoint[] => [
  startPoint,
  ...bendPoints,
  endPoint,
];

const distance = (a: ElkPoint, b: ElkPoint): number => Math.hypot(b.x - a.x, b.y - a.y);

const polylineLength = (points: readonly ElkPoint[]): number =>
  points.slice(1).reduce((sum, point, i) => sum + distance(points[i], point), 0);

/** Straight pieces a Bézier is cut into to measure it. Sub-pixel error at edge scale. */
const BEZIER_SAMPLES = 16;

/** Point at `t` on a Bézier of any degree — de Casteljau's repeated interpolation. */
const bezierPoint = (control: readonly ElkPoint[], t: number): ElkPoint =>
  control.length === 1
    ? control[0]
    : bezierPoint(
        control.slice(1).map((point, i) => ({
          x: control[i].x + (point.x - control[i].x) * t,
          y: control[i].y + (point.y - control[i].y) * t,
        })),
        t,
      );

const bezierLength = (control: readonly ElkPoint[]): number =>
  polylineLength(
    Array.from({ length: BEZIER_SAMPLES + 1 }, (_, i) => bezierPoint(control, i / BEZIER_SAMPLES)),
  );

/**
 * Length of one SPLINES section. Mirrors {@link splineCommands}: full
 * cubics chained anchor to anchor, then a closing line / quadratic /
 * cubic onto the endpoint, depending on how many control points remain.
 */
const splineLength = ({ startPoint, endPoint, bendPoints = [] }: ElkEdgeSection): number => {
  const cubics = chunk(bendPoints, 3).filter((group) => group.length === 3);
  const anchors = [startPoint, ...cubics.map(([, , anchor]) => anchor)];
  const closer = [anchors[cubics.length], ...bendPoints.slice(cubics.length * 3), endPoint];
  return [...cubics.map((group, i) => [anchors[i], ...group]), closer].reduce(
    (sum, control) => sum + bezierLength(control),
    0,
  );
};

const sectionBody = (mode: RoutingMode, section: ElkEdgeSection): string[] =>
  mode === "SPLINES" ? splineCommands(section) : polylineCommands(section);

const polylineCommands = ({ endPoint, bendPoints = [] }: ElkEdgeSection): string[] => [
  ...bendPoints.map((p) => `L ${p.x} ${p.y}`),
  `L ${endPoint.x} ${endPoint.y}`,
];

/**
 * ELK SPLINES emits control points as `(3N - 1)` bend points for N
 * cubic segments — `[c1 c2 a1 c3 c4 a2 ... c(2N-1) c(2N)]` — where each
 * anchor `aᵢ` is the join between two cubics and the final endpoint
 * is left implicit (equals `section.endPoint`). We chunk into triples
 * (full cubics) plus a tail of 0/1/2 control points that closes onto
 * the endpoint with `L` / `Q` / `C` respectively.
 */
const splineCommands = ({ endPoint, bendPoints = [] }: ElkEdgeSection): string[] => {
  const fullCubics = chunk(bendPoints, 3)
    .filter((g) => g.length === 3)
    .map(([c1, c2, c3]) => `C ${c1.x} ${c1.y}, ${c2.x} ${c2.y}, ${c3.x} ${c3.y}`);

  const tail = bendPoints.slice(bendPoints.length - (bendPoints.length % 3));
  const closer = SPLINE_CLOSERS[tail.length](tail, endPoint);

  return [...fullCubics, closer];
};

/** Closes a SPLINES path onto endPoint based on the trailing-bend remainder. */
const SPLINE_CLOSERS: Record<number, (tail: ElkPoint[], end: ElkPoint) => string> = {
  0: (_, end) => `L ${end.x} ${end.y}`,
  1: ([c1], end) => `Q ${c1.x} ${c1.y}, ${end.x} ${end.y}`,
  2: ([c1, c2], end) => `C ${c1.x} ${c1.y}, ${c2.x} ${c2.y}, ${end.x} ${end.y}`,
};

const chunk = <T>(xs: readonly T[], size: number): T[][] =>
  xs.reduce<T[][]>((groups, x, i) => {
    if (i % size === 0) groups.push([]);
    groups[groups.length - 1].push(x);
    return groups;
  }, []);
