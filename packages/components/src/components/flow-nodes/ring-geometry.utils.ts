/**
 * Geometry of a node's status ring — one source of truth for the
 * renderer (`StatusRing` draws it), for the progress wave's route along
 * it, and for the editor, which needs the route's length to time the
 * wave at a constant speed.
 *
 * Pure numbers and strings: no React, no DOM.
 */

import type { RingType } from "com.db.tws.xsight.flow.api";
import { NODE_SIDE_PORT_OFFSET, type WaveNodeLength } from "com.db.tws.xsight.flow.core";
import type { HandleOrientation } from "./handle-orientation-context";
import { NODE_WIDTH } from "./node-constants";

/** Gap between a node's body and its *outer* ring, in px. */
export const RING_GAP = 20;
/** Stroke width of the ring line, in px. */
export const RING_STROKE = 2;
/** Corner radius of the node body (`rounded-lg`) — an inset ring hugs it. */
const NODE_RADIUS = 8;

/** Border widths of a node's body, in px. */
export interface NodeBorder {
  top: number;
  right: number;
  bottom: number;
  left: number;
}

/**
 * The plain `border` every node body has. Some bodies differ — an
 * initiation node has a 4 px accent on the left, a subflow node 2 px all
 * round — which is why the renderer measures the real one.
 */
export const DEFAULT_NODE_BORDER: NodeBorder = { top: 1, right: 1, bottom: 1, left: 1 };

/** The ring's rounded rectangle, in the coordinates of its own `<svg>`. */
export interface RingRect {
  x: number;
  y: number;
  width: number;
  height: number;
  radius: number;
}

export interface RingBox {
  /** Size of the `<svg>` that holds the ring. */
  svgWidth: number;
  svgHeight: number;
  /**
   * CSS `top` / `left` of the `<svg>`. An absolutely positioned child is
   * placed from its parent's padding box, which starts *inside* the
   * border — so these reach back out over the body's own border.
   */
  top: number;
  left: number;
  rect: RingRect;
  /**
   * Height, in `<svg>` coordinates, of the line edges attach on in a
   * horizontal layout. The layout pins it a fixed distance below the top
   * of the body ({@link NODE_SIDE_PORT_OFFSET}) — *not* at mid-height, so
   * on a node taller than the layout assumes it sits above the middle.
   */
  portY: number;
}

/**
 * Where the ring sits for a node whose body content is `height` px tall
 * (its measured content box) inside `border`. An outer ring stands
 * {@link RING_GAP} clear of the body; an inset ring lies on its outer
 * edge, covering the border — symmetrically, whatever the border widths.
 */
export function ringBox(
  height: number,
  variant: RingType,
  border: NodeBorder = DEFAULT_NODE_BORDER,
): RingBox {
  // How far the `<svg>` reaches past the body's outer edge on every side:
  // out to the ring line's centre, plus half its stroke.
  const reach = variant === "inset" ? 0 : RING_GAP + RING_STROKE / 2;
  const svgWidth = NODE_WIDTH + reach * 2;
  const svgHeight = height + border.top + border.bottom + reach * 2;
  const rect: RingRect = {
    x: RING_STROKE / 2,
    y: RING_STROKE / 2,
    width: svgWidth - RING_STROKE,
    height: svgHeight - RING_STROKE,
    radius: variant === "inset" ? NODE_RADIUS : NODE_RADIUS + RING_GAP,
  };
  // Top of the body, then down to the port line — kept on the straight
  // part of the ring's side so the wave never starts mid-corner.
  const portLine = reach + NODE_SIDE_PORT_OFFSET;
  const straightTop = rect.y + rect.radius;
  const straightBottom = Math.max(straightTop, rect.y + rect.height - rect.radius);
  return {
    svgWidth,
    svgHeight,
    top: -(reach + border.top),
    left: -(reach + border.left),
    rect,
    portY: Math.min(Math.max(portLine, straightTop), straightBottom),
  };
}

export interface RingWavePaths {
  /**
   * Part of the ring, clockwise from where the incoming edge meets it to
   * where the outgoing edge leaves — the wave's way *across* the node.
   */
  transit: string;
  /**
   * The whole ring, clockwise from that same entry point and back to it
   * — the wave's lap around a running node.
   */
  loop: string;
}

/**
 * The wave's routes along a ring. Edges attach on the left and right
 * sides in a horizontal layout (on the port line) and at the middle of
 * the top and bottom in a vertical one. The wave always travels clockwise
 * from the entry, so a wave that arrives on a running ring carries
 * straight on into its lap.
 */
export function ringWavePaths(
  { rect, portY }: RingBox,
  orientation: HandleOrientation,
): RingWavePaths {
  const { x, y, width, height, radius: r } = rect;
  const left = x;
  const right = x + width;
  const top = y;
  const bottom = y + height;
  const midX = x + width / 2;
  const arc = (toX: number, toY: number) => `A ${r} ${r} 0 0 1 ${toX} ${toY}`;

  // Clockwise, corner by corner. Each entry runs the side leading into
  // the corner, then turns it.
  const topRight = `L ${right - r} ${top} ${arc(right, top + r)}`;
  const bottomRight = `L ${right} ${bottom - r} ${arc(right - r, bottom)}`;
  const bottomLeft = `L ${left + r} ${bottom} ${arc(left, bottom - r)}`;
  const topLeft = `L ${left} ${top + r} ${arc(left + r, top)}`;

  const horizontal = orientation === "horizontal";
  const entry = horizontal ? `${left} ${portY}` : `${midX} ${top}`;
  const exit = horizontal ? `${right} ${portY}` : `${midX} ${bottom}`;
  const there = horizontal ? [topLeft, topRight] : [topRight, bottomRight];
  const back = horizontal ? [bottomRight, bottomLeft] : [bottomLeft, topLeft];

  const transit = [`M ${entry}`, ...there, `L ${exit}`].join(" ");
  return { transit, loop: [transit, ...back, `L ${entry}`].join(" ") };
}

/** Length of one full lap of the ring, in px. */
export const ringLapLength = ({ width, height, radius }: RingRect): number =>
  2 * (width + height) - 8 * radius + 2 * Math.PI * radius;

/**
 * Length of the wave's way across the ring, in px — the `transit` route
 * of {@link ringWavePaths}. Vertically that is exactly half a lap (top
 * middle to bottom middle); horizontally it is the stretch above the
 * port line: up one side, over the top, down the other.
 */
export function ringTransitLength(
  { rect, portY }: RingBox,
  orientation: HandleOrientation,
): number {
  if (orientation === "vertical") return ringLapLength(rect) / 2;
  const sideRise = portY - rect.y - rect.radius;
  return 2 * sideRise + Math.PI * rect.radius + (rect.width - 2 * rect.radius);
}

/**
 * Pixel distances the progress wave covers on a ring-bearing node whose
 * body is `bodyHeight` px tall *on screen* — border included, which is
 * what React Flow measures. Assumes the plain border; the pixel or two a
 * thicker one would add is immaterial to timing.
 */
export function ringWaveLengths(
  bodyHeight: number,
  variant: RingType,
  orientation: HandleOrientation,
): WaveNodeLength {
  const { top, bottom } = DEFAULT_NODE_BORDER;
  const box = ringBox(bodyHeight - top - bottom, variant);
  return { transit: ringTransitLength(box, orientation), lap: ringLapLength(box.rect) };
}

/**
 * Pixel distance the wave covers passing a node that draws no ring: it
 * dips out of sight at the entry handle and resurfaces at the exit
 * handle, a straight line through the body.
 */
export const bodyTransitLength = (bodyHeight: number, orientation: HandleOrientation): number =>
  orientation === "horizontal" ? NODE_WIDTH : bodyHeight;
