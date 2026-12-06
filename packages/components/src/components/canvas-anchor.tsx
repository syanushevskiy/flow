import { useCallback, type HTMLAttributes } from "react";
import { createPortal } from "react-dom";
import { useStore, type ReactFlowState, type Transform } from "@xyflow/react";
import { cn } from "../lib/cn";
import type { AnchorAlign, AnchorSide } from "../lib/anchor-placement";
import { edgeAnchorPoint } from "./edges/edge-anchor.utils";

/** What a {@link CanvasAnchor} attaches to: a node's box, or an edge's label anchor. */
export interface CanvasAnchorTarget {
  kind: "node" | "edge";
  id: string;
}

export interface CanvasAnchorProps extends HTMLAttributes<HTMLDivElement> {
  target: CanvasAnchorTarget;
  /** Side of the target it opens on. Default `"bottom"`. */
  side?: AnchorSide;
  /** Gap between the target and the content, in screen px. Default `10`. */
  offset?: number;
  /** Alignment along the target's horizontal extent. Default `"center"`. */
  align?: AnchorAlign;
}

/**
 * Stacking of the anchored content inside the canvas: above React Flow's
 * panels (`z-index: 5` — minimap, zoom controls, the View menu's trigger)
 * as well as the graph. An open View menu raises its own panel higher.
 */
export const CANVAS_ANCHOR_Z_INDEX = 10;

/** A box in flow coordinates — a node's bounds, or an edge's anchor point (no size). */
interface FlowBox {
  x: number;
  y: number;
  width: number;
  height: number;
}

const sameBox = (a: FlowBox | null, b: FlowBox | null) =>
  a === b ||
  (!!a && !!b && a.x === b.x && a.y === b.y && a.width === b.width && a.height === b.height);

function targetBox(state: ReactFlowState, kind: CanvasAnchorTarget["kind"], id: string) {
  if (kind === "node") {
    const node = state.nodeLookup.get(id);
    if (!node) return null;
    const { x, y } = node.internals.positionAbsolute;
    return { x, y, width: node.measured.width ?? 0, height: node.measured.height ?? 0 };
  }
  const edge = state.edgeLookup.get(id);
  const point = edgeAnchorPoint(
    edge,
    edge ? state.nodeLookup.get(edge.source) : undefined,
    edge ? state.nodeLookup.get(edge.target) : undefined,
  );
  return point ? { x: point.x, y: point.y, width: 0, height: 0 } : null;
}

/** Where along the box's width the content lines up, and how far it shifts back by its own width. */
const ALIGN_AT: Record<AnchorAlign, number> = { start: 0, center: 0.5, end: 1 };
const ALIGN_SHIFT: Record<AnchorAlign, number> = { start: 0, center: -50, end: -100 };

/**
 * Screen-space CSS transform that puts content next to a flow-space box:
 * under it (`bottom`) or above it (`top`, pinned by its bottom edge), lined
 * up with the box's left edge, centre or right edge. The same geometry as
 * React Flow's `NodeToolbar`, so a panel's own percentage shifts (see
 * `usePanelDragResize`) stay valid.
 */
export function canvasAnchorTransform(
  box: FlowBox,
  [tx, ty, zoom]: Transform,
  side: AnchorSide,
  offset: number,
  align: AnchorAlign,
): string {
  const x = (box.x + box.width * ALIGN_AT[align]) * zoom + tx;
  const shift = ALIGN_SHIFT[align];
  if (side === "top") {
    return `translate(${x}px, ${box.y * zoom + ty - offset}px) translate(${shift}%, -100%)`;
  }
  return `translate(${x}px, ${(box.y + box.height) * zoom + ty + offset}px) translate(${shift}%, 0)`;
}

const transformSelector = (state: ReactFlowState) => state.transform;
const rootSelector = (state: ReactFlowState) => state.domNode;

/**
 * Renders its children next to a node or an edge at SCREEN scale —
 * readable at any zoom, tracking the element through pan, zoom, drag and
 * relayout — like React Flow's `NodeToolbar` (and our `EdgeToolbar`), but
 * in the canvas's top layer: portalled into the React Flow root, above
 * the graph AND the canvas panels. A form anchored here is never covered
 * by the zoom controls or the minimap; anything inside a toolbar layer
 * is, because React Flow stacks its whole renderer under its panels.
 *
 * Outside the renderer, so pointer and wheel events in it never pan or
 * zoom the canvas. Must be rendered inside a `<ReactFlow>`.
 */
export function CanvasAnchor({
  target,
  side = "bottom",
  offset = 10,
  align = "center",
  className,
  style,
  children,
  ...rest
}: CanvasAnchorProps) {
  const { kind, id } = target;
  const box = useStore(
    useCallback((state: ReactFlowState) => targetBox(state, kind, id), [kind, id]),
    sameBox,
  );
  const transform = useStore(transformSelector);
  const root = useStore(rootSelector);

  if (!box || !root) return null;

  return createPortal(
    <div
      {...rest}
      data-kind={kind}
      data-id={id}
      className={cn("react-flow__canvas-anchor", className)}
      style={{
        position: "absolute",
        top: 0,
        left: 0,
        transform: canvasAnchorTransform(box, transform, side, offset, align),
        zIndex: CANVAS_ANCHOR_Z_INDEX,
        ...style,
      }}
    >
      {children}
    </div>,
    root,
  );
}
