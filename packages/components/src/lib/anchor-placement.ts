/**
 * Placement maths for a panel anchored to something on the canvas (a node
 * box, or an edge's midpoint) — which side of the anchor it opens on, how
 * it aligns along that side, and how tall it may grow. Pure: screen-space
 * numbers in, a decision out. No React, no DOM.
 *
 * All coordinates are in screen pixels relative to the canvas container's
 * top-left corner (the space React Flow's `NodeToolbar` positions in).
 */

export interface AnchorRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface ContainerSize {
  width: number;
  height: number;
}

/** Which side of the anchor the panel opens on. */
export type AnchorSide = "top" | "bottom";

/**
 * Alignment along the anchor's horizontal extent — the same vocabulary as
 * React Flow's `NodeToolbar` `align`: `start` lines the panel's left edge up
 * with the anchor's left edge, `end` the right edges, `center` the centres.
 */
export type AnchorAlign = "start" | "center" | "end";

export interface AnchorPlacement {
  side: AnchorSide;
  align: AnchorAlign;
  /** Height budget for the panel in px — its body scrolls past this. */
  maxHeight: number;
}

export interface ChooseAnchorPlacementOptions {
  /** The panel's rendered width in px (used to decide horizontal alignment). */
  panelWidth: number;
  /** Gap between the anchor and the panel, in px. */
  offset: number;
  /** Clearance kept from the container edges, in px. Default `8`. */
  margin?: number;
  /** The panel never gets a budget below this, in px. Default `160`. */
  minHeight?: number;
  /** The panel never gets a budget above this, in px. Default `480`. */
  maxHeight?: number;
}

const DEFAULT_MARGIN = 8;
const DEFAULT_MIN_HEIGHT = 160;
const DEFAULT_MAX_HEIGHT = 480;

/**
 * Chooses where an anchored panel opens:
 *
 * - **Side** — below the anchor by default (the same side as the on-node
 *   context preview). It flips above only when the room below cannot hold a
 *   full-height panel AND there is more room above, so a node near the
 *   bottom of the canvas never gets a panel clipped by the canvas edge.
 * - **Align** — centred on the anchor, unless a centred panel would cross
 *   the left/right container edge; then it hugs the anchor's near edge.
 * - **Height** — the room left on the chosen side, clamped to
 *   `[minHeight, maxHeight]`, so the panel's pinned footer (its Save
 *   button) stays on screen and only the body scrolls.
 */
export function chooseAnchorPlacement(
  anchor: AnchorRect,
  container: ContainerSize,
  options: ChooseAnchorPlacementOptions,
): AnchorPlacement {
  const margin = options.margin ?? DEFAULT_MARGIN;
  const minHeight = options.minHeight ?? DEFAULT_MIN_HEIGHT;
  const cap = options.maxHeight ?? DEFAULT_MAX_HEIGHT;

  const roomBelow = container.height - (anchor.y + anchor.height) - options.offset - margin;
  const roomAbove = anchor.y - options.offset - margin;
  const side: AnchorSide = roomBelow >= cap || roomBelow >= roomAbove ? "bottom" : "top";
  const room = side === "bottom" ? roomBelow : roomAbove;
  const maxHeight = Math.round(Math.max(minHeight, Math.min(cap, room)));

  const centre = anchor.x + anchor.width / 2;
  const half = options.panelWidth / 2;
  const align: AnchorAlign =
    centre - half < margin ? "start" : centre + half > container.width - margin ? "end" : "center";

  return { side, align, maxHeight };
}

/** A box on screen (viewport px, e.g. from `getBoundingClientRect`). */
export interface ScreenRect {
  left: number;
  top: number;
  width: number;
  height: number;
}

/** The screen area something must stay inside (viewport px). */
export interface BoundaryRect {
  left: number;
  top: number;
  right: number;
  bottom: number;
}

/**
 * The smallest shift `{ dx, dy }` that brings `rect` inside `bounds`, keeping
 * `margin` px clear of its edges. On an axis where `rect` is too big to fit,
 * its leading (left / top) edge is kept inside instead — that is where a
 * floating panel's header and move grip are, so it can always be grabbed.
 */
export function fitRectInside(
  rect: ScreenRect,
  bounds: BoundaryRect,
  margin = DEFAULT_MARGIN,
): { dx: number; dy: number } {
  const shiftInto = (start: number, length: number, min: number, max: number) => {
    const lowest = min + margin;
    const highest = max - margin - length;
    if (highest < lowest) return lowest - start;
    return Math.min(highest, Math.max(lowest, start)) - start;
  };
  return {
    dx: shiftInto(rect.left, rect.width, bounds.left, bounds.right),
    dy: shiftInto(rect.top, rect.height, bounds.top, bounds.bottom),
  };
}
