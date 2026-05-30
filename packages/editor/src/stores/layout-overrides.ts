import { computeAppendixBounds, computeRingBounds } from "com.db.tws.xsight.flow.components";
import {
  NODE_HEIGHT,
  NODE_WIDTH,
  type ElkMargin,
  type LayoutDirection,
} from "com.db.tws.xsight.flow.core";
import type { RingType } from "com.db.tws.xsight.flow.api";

export interface LayoutOverrides {
  widthOverrides: Map<string, number>;
  heightOverrides: Map<string, number>;
  bodyOffsets: Map<string, { x: number; y: number }>;
  /** Per-node margins reserved around the box (appendix overhang in vertical). */
  margins: Map<string, ElkMargin>;
}

/** Sums two per-node override maps. Missing keys default to zero on each side. */
const mergeOverrides = (
  a: ReadonlyMap<string, number>,
  b: ReadonlyMap<string, number>,
): Map<string, number> =>
  new Map(
    [...new Set([...a.keys(), ...b.keys()])].map(
      (k) => [k, (a.get(k) ?? 0) + (b.get(k) ?? 0)] as const,
    ),
  );

export interface ComputeLayoutOverridesArgs {
  nodes: ReadonlyArray<{ id: string; type: string; data?: unknown }>;
  direction: LayoutDirection;
  globalRingType: RingType | null;
}

/**
 * One-shot per-node ELK bbox inflation. Sums two contributions:
 *
 *  1. **Ring inflation** (`computeRingBounds`) — outer-ring nodes get
 *     `2 * RING_GAP` so ELK ports align with the React Flow handle.
 *  2. **Appendix inflation** (`computeAppendixBounds`) — nodes whose
 *     `data` contains appendix entries reserve room on the axis
 *     perpendicular to the layout direction so siblings don't collide.
 *
 * Pure function — no React, no stores. Called inline by
 * `useLayoutEngine` per layout run so the override Maps are always
 * keyed by the *current* document's node ids (no stale-closure bug).
 */
export function computeLayoutOverrides({
  nodes,
  direction,
  globalRingType,
}: ComputeLayoutOverridesArgs): LayoutOverrides {
  const ring = computeRingBounds({ nodes, globalRingType });
  const appendix = computeAppendixBounds({
    nodes,
    direction,
    nodeWidth: NODE_WIDTH,
    nodeHeight: NODE_HEIGHT,
  });
  return {
    widthOverrides: mergeOverrides(ring.widthOverrides, appendix.widthOverrides),
    heightOverrides: mergeOverrides(ring.heightOverrides, appendix.heightOverrides),
    bodyOffsets: ring.bodyOffsets,
    // Only the appendix contributes margins today (rings inflate the box).
    margins: appendix.margins,
  };
}
