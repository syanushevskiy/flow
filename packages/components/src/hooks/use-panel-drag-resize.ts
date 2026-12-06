import { useLayoutEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import {
  fitRectInside,
  type AnchorAlign,
  type AnchorSide,
  type BoundaryRect,
  type ScreenRect,
} from "../lib/anchor-placement";

export interface PanelSize {
  width: number;
  height: number;
}

export interface PanelOffset {
  x: number;
  y: number;
}

export interface UsePanelDragResizeOptions {
  /** Side of its anchor the panel opened on (see `chooseAnchorPlacement`). Default `"bottom"`. */
  side?: AnchorSide;
  /** How the panel is aligned to its anchor. Default `"center"`. */
  align?: AnchorAlign;
  /** Smallest size a resize can reach. */
  minSize?: PanelSize;
  /** Largest size a resize or the expand toggle can reach (e.g. the canvas size). */
  maxSize?: PanelSize;
  /** The size the expand toggle grows the panel to (clamped to `maxSize` and the boundary). */
  expandedSize?: PanelSize;
  /**
   * The screen area the panel must stay inside while it is dragged, resized
   * or expanded — `null` for no limit. Default: the React Flow canvas
   * (`.react-flow`) around the panel, see {@link canvasBoundary}.
   */
  getBoundary?: (panel: HTMLElement) => BoundaryRect | null;
}

export const PANEL_MIN_SIZE: PanelSize = { width: 260, height: 160 };
export const PANEL_MAX_SIZE: PanelSize = { width: 1200, height: 1200 };
export const PANEL_EXPANDED_SIZE: PanelSize = { width: 640, height: 560 };
/** Clearance kept between the panel and its boundary's edges, in px. */
export const PANEL_BOUNDARY_MARGIN = 8;
/** Arrow-key step for moving/resizing, in px — `Shift` takes the large step. */
export const PANEL_KEYBOARD_STEP = 10;
export const PANEL_KEYBOARD_STEP_LARGE = 50;

/**
 * The default boundary: the React Flow canvas the panel floats in. The
 * canvas clips its overlay layer, so anything outside it — the panel's
 * header with its move grip included — would be cut off and unreachable.
 * A canvas that is not laid out (hidden, or jsdom) gives no usable bounds.
 */
export function canvasBoundary(panel: HTMLElement): BoundaryRect | null {
  const rect = panel.closest(".react-flow")?.getBoundingClientRect();
  return rect && rect.width > 0 && rect.height > 0 ? rect : null;
}

/**
 * How much of a width/height change shifts an anchored panel's top-left
 * corner. The anchoring wrapper (`CanvasAnchor`, `NodeToolbar`, `EdgeToolbar`) translates
 * the panel by a percentage of its own size — `-50%` across for a centred
 * panel, `-100%` up for one opened above its anchor — so growing it moves
 * that corner by the same fraction. A corner-grip resize adds the fraction
 * back to the offset, keeping the top-left corner still and the grip under
 * the pointer; the expand toggle uses it to predict where the bigger panel
 * will land.
 */
const ALIGN_FRACTION: Record<AnchorAlign, number> = { start: 0, center: 0.5, end: 1 };
const SIDE_FRACTION: Record<AnchorSide, number> = { bottom: 0, top: 1 };

const ARROW_DIRECTIONS: Record<string, readonly [number, number]> = {
  ArrowLeft: [-1, 0],
  ArrowRight: [1, 0],
  ArrowUp: [0, -1],
  ArrowDown: [0, 1],
};

const clamp = (value: number, min: number, max: number) =>
  Math.min(Math.max(min, max), Math.max(min, value));

type GestureKind = "move" | "resize";

/** Where the panel is when a move/resize starts — what the step is applied to. */
interface GestureOrigin {
  offset: PanelOffset;
  size: PanelSize;
  /** On-screen box (offset included); `null` when there is nothing to measure. */
  rect: ScreenRect | null;
  bounds: BoundaryRect | null;
}

interface Gesture extends GestureOrigin {
  kind: GestureKind;
  pointerId: number;
  startX: number;
  startY: number;
}

/**
 * Lets a canvas-anchored panel be dragged away from its anchor and resized
 * — by pointer (drag the header / the corner grip) and by keyboard (arrow
 * keys on the move/resize handles, `Shift` for big steps) — plus an expand
 * toggle that grows it to a large size in one click (the single-pointer
 * alternative to dragging the grip, WCAG 2.5.7) and back.
 *
 * - **Move** offsets the panel from where its anchor places it. The offset
 *   is in screen px and rides on top of the anchoring, so a moved panel
 *   still travels with its node/edge when the canvas pans or zooms.
 * - **Resize** (grip, bottom-right) keeps the panel's top-left corner still
 *   — see {@link ALIGN_FRACTION}.
 * - **Expand** grows the panel to {@link PANEL_EXPANDED_SIZE} (never bigger
 *   than the boundary), then shifts it so all of it is on screen; collapsing
 *   restores the size and offset it had.
 * - **Reset** returns to the content-driven size at the spot it opened at.
 * - **Opening** — a panel that would hang past a canvas edge slides onto
 *   the canvas before its first paint (see the effect for when).
 *
 * None of these can take the panel outside its boundary (the canvas, by
 * default), so its header — the handle to drag it back — never ends up
 * cut off. Only panning the canvas can carry it off-screen, along with its
 * node.
 *
 * Pure presentation state: remount the panel (`key`) to start fresh.
 */
export function usePanelDragResize({
  side = "bottom",
  align = "center",
  minSize = PANEL_MIN_SIZE,
  maxSize = PANEL_MAX_SIZE,
  expandedSize = PANEL_EXPANDED_SIZE,
  getBoundary = canvasBoundary,
}: UsePanelDragResizeOptions = {}) {
  const panelRef = useRef<HTMLDivElement>(null);
  const gesture = useRef<Gesture | null>(null);
  const [offset, setOffset] = useState<PanelOffset>({ x: 0, y: 0 });
  /** `null` = content-driven (the panel's own CSS width / height). */
  const [size, setSize] = useState<PanelSize | null>(null);
  /** What collapsing restores; non-null exactly while expanded. */
  const [beforeExpand, setBeforeExpand] = useState<{
    offset: PanelOffset;
    size: PanelSize | null;
  } | null>(null);
  /** Where the panel opened — and where Reset puts it back (see the effect below). */
  const openingOffset = useRef<PanelOffset>({ x: 0, y: 0 });

  // Before the first paint, slide the panel just enough to be all on the
  // canvas — once, on mount:
  // - sideways, when a wide panel would hang past the left or right edge
  //   (its anchor's alignment only picks the best of three spots);
  // - up or down, only when the canvas is too short for it on either side
  //   of its anchor. It then overlaps its node rather than open with its
  //   header — title, move grip, close — or its Save row cut off. With
  //   room, the anchoring already sized it to fit, and nothing moves.
  useLayoutEffect(() => {
    const el = panelRef.current;
    const bounds = el ? getBoundary(el) : null;
    if (!el || !bounds) return;
    const box = el.getBoundingClientRect();
    const { dx, dy } = fitRectInside(
      { left: box.left, top: box.top, width: box.width, height: box.height },
      bounds,
      PANEL_BOUNDARY_MARGIN,
    );
    if (dx === 0 && dy === 0) return;
    openingOffset.current = { x: dx, y: dy };
    setOffset(openingOffset.current);
  }, []);

  const clampSize = (next: PanelSize, max: PanelSize = maxSize): PanelSize => ({
    width: Math.round(clamp(next.width, minSize.width, Math.min(max.width, maxSize.width))),
    height: Math.round(clamp(next.height, minSize.height, Math.min(max.height, maxSize.height))),
  });

  /** Current rendered size — layout size, unaffected by the offset transform. */
  const measure = (): PanelSize => {
    const el = panelRef.current;
    return el && el.offsetWidth > 0
      ? { width: el.offsetWidth, height: el.offsetHeight }
      : (size ?? minSize);
  };

  /** Snapshot of where the panel is now, for a move/resize to start from. */
  const origin = (): GestureOrigin => {
    const el = panelRef.current;
    const box = el?.getBoundingClientRect();
    return {
      offset,
      size: size ?? measure(),
      rect: box ? { left: box.left, top: box.top, width: box.width, height: box.height } : null,
      bounds: el ? getBoundary(el) : null,
    };
  };

  /** Move from `from` by (dx, dy), stopping at the boundary. */
  const moveFrom = (from: GestureOrigin, dx: number, dy: number) => {
    let x = from.offset.x + dx;
    let y = from.offset.y + dy;
    if (from.rect && from.bounds) {
      const fit = fitRectInside(
        { ...from.rect, left: from.rect.left + dx, top: from.rect.top + dy },
        from.bounds,
        PANEL_BOUNDARY_MARGIN,
      );
      x += fit.dx;
      y += fit.dy;
    }
    setOffset({ x, y });
  };

  /**
   * Resize from `from` by (dx, dy), keeping the top-left corner still — and
   * the bottom-right corner inside the boundary.
   */
  const resizeFrom = (from: GestureOrigin, dx: number, dy: number) => {
    const room =
      from.rect && from.bounds
        ? {
            width: from.bounds.right - PANEL_BOUNDARY_MARGIN - from.rect.left,
            height: from.bounds.bottom - PANEL_BOUNDARY_MARGIN - from.rect.top,
          }
        : maxSize;
    const next = clampSize({ width: from.size.width + dx, height: from.size.height + dy }, room);
    setSize(next);
    setOffset({
      x: from.offset.x + (next.width - from.size.width) * ALIGN_FRACTION[align],
      y: from.offset.y + (next.height - from.size.height) * SIDE_FRACTION[side],
    });
    // A hand-picked size supersedes the expanded state.
    setBeforeExpand(null);
  };

  const startGesture = (kind: GestureKind) => (e: PointerEvent<HTMLElement>) => {
    if (e.button !== 0) return;
    const target = e.target instanceof Element ? e.target : null;
    // On the header, a press on one of its buttons (close, expand) is a
    // click — only the move grip itself (or bare header) starts a drag.
    if (
      kind === "move" &&
      target?.closest("button") &&
      !target.closest("[data-panel-move-handle]")
    ) {
      return;
    }
    // No text selection / native drag while the pointer drags the panel.
    e.preventDefault();
    e.currentTarget.setPointerCapture?.(e.pointerId);
    gesture.current = {
      ...origin(),
      kind,
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
    };
  };

  const onPointerMove = (e: PointerEvent<HTMLElement>) => {
    const g = gesture.current;
    if (!g || g.pointerId !== e.pointerId) return;
    const dx = e.clientX - g.startX;
    const dy = e.clientY - g.startY;
    if (g.kind === "move") moveFrom(g, dx, dy);
    else resizeFrom(g, dx, dy);
  };

  const endGesture = (e: PointerEvent<HTMLElement>) => {
    if (gesture.current?.pointerId !== e.pointerId) return;
    gesture.current = null;
    e.currentTarget.releasePointerCapture?.(e.pointerId);
  };

  const nudge = (kind: GestureKind) => (e: KeyboardEvent<HTMLElement>) => {
    const direction = ARROW_DIRECTIONS[e.key];
    if (!direction) return;
    e.preventDefault();
    e.stopPropagation();
    const step = e.shiftKey ? PANEL_KEYBOARD_STEP_LARGE : PANEL_KEYBOARD_STEP;
    const dx = direction[0] * step;
    const dy = direction[1] * step;
    if (kind === "move") moveFrom(origin(), dx, dy);
    else resizeFrom(origin(), dx, dy);
  };

  const expand = () => {
    const from = origin();
    const { bounds, rect } = from;
    // Never bigger than the area it has to fit in.
    const target = clampSize(
      expandedSize,
      bounds
        ? {
            width: bounds.right - bounds.left - 2 * PANEL_BOUNDARY_MARGIN,
            height: bounds.bottom - bounds.top - 2 * PANEL_BOUNDARY_MARGIN,
          }
        : maxSize,
    );
    let next = offset;
    if (rect && bounds) {
      // Where the anchoring will put the panel once it has the new size: a
      // panel opened above its node is pinned by its bottom edge, so it
      // grows upward — straight past the top of the canvas, header first —
      // unless it is shifted back inside.
      const fit = fitRectInside(
        {
          left: rect.left - (target.width - from.size.width) * ALIGN_FRACTION[align],
          top: rect.top - (target.height - from.size.height) * SIDE_FRACTION[side],
          width: target.width,
          height: target.height,
        },
        bounds,
        PANEL_BOUNDARY_MARGIN,
      );
      next = { x: offset.x + fit.dx, y: offset.y + fit.dy };
    }
    setBeforeExpand({ offset, size });
    setSize(target);
    setOffset(next);
  };

  const toggleExpanded = () => {
    if (!beforeExpand) {
      expand();
      return;
    }
    setOffset(beforeExpand.offset);
    setSize(beforeExpand.size);
    setBeforeExpand(null);
  };

  const reset = () => {
    gesture.current = null;
    setOffset(openingOffset.current);
    setSize(null);
    setBeforeExpand(null);
  };

  const pointerHandlers = (kind: GestureKind) => ({
    onPointerDown: startGesture(kind),
    onPointerMove,
    onPointerUp: endGesture,
    onPointerCancel: endGesture,
  });

  return {
    panelRef,
    offset,
    size,
    expanded: beforeExpand !== null,
    /** Pointer handlers for the drag surface (the header). */
    moveSurfaceProps: pointerHandlers("move"),
    /** Arrow-key handler for the focusable move grip. */
    onMoveKeyDown: nudge("move"),
    /** Pointer + arrow-key handlers for the resize grip. */
    resizeHandleProps: { ...pointerHandlers("resize"), onKeyDown: nudge("resize") },
    toggleExpanded,
    reset,
  };
}
