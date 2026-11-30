import { useCallback, type HTMLAttributes } from "react";
import { createPortal } from "react-dom";
import { Position, useStore, type ReactFlowState, type Transform } from "@xyflow/react";
import { cn } from "../../lib/cn";
import type { AnchorAlign } from "../../lib/anchor-placement";
import { edgeAnchorPoint, type FlowPoint } from "./edge-anchor.utils";

export interface EdgeToolbarProps extends HTMLAttributes<HTMLDivElement> {
  /** Id of the edge the toolbar attaches to. */
  edgeId: string;
  /**
   * Shown when `true`, hidden when `false`. When omitted, shown while the
   * edge is selected — the same default as React Flow's `NodeToolbar`.
   */
  isVisible?: boolean;
  /** Side of the edge's anchor point the toolbar opens on. Default `Top`. */
  position?: Position;
  /** Gap between the anchor point and the toolbar, in px. Default `10`. */
  offset?: number;
  /** Alignment along the chosen side. Default `"center"`. */
  align?: AnchorAlign;
}

/** Same stacking as a selected node's `NodeToolbar` (selected z 1000 + 1). */
const EDGE_TOOLBAR_Z_INDEX = 1001;

const rendererSelector = (state: ReactFlowState) =>
  state.domNode?.querySelector<HTMLElement>(".react-flow__renderer") ?? null;
const transformSelector = (state: ReactFlowState) => state.transform;

const samePoint = (a: FlowPoint | null, b: FlowPoint | null) =>
  a === b || (!!a && !!b && a.x === b.x && a.y === b.y);

const ALIGN_SHIFT: Record<AnchorAlign, number> = { start: 0, center: -50, end: -100 };

/** Screen-space CSS transform for a toolbar anchored at a flow-space point. */
function edgeToolbarTransform(
  point: FlowPoint,
  [tx, ty, zoom]: Transform,
  position: Position,
  offset: number,
  align: AnchorAlign,
): string {
  const x = point.x * zoom + tx;
  const y = point.y * zoom + ty;
  const shift = ALIGN_SHIFT[align];
  switch (position) {
    case Position.Bottom:
      return `translate(${x}px, ${y + offset}px) translate(${shift}%, 0)`;
    case Position.Left:
      return `translate(${x - offset}px, ${y}px) translate(-100%, ${shift}%)`;
    case Position.Right:
      return `translate(${x + offset}px, ${y}px) translate(0, ${shift}%)`;
    default:
      return `translate(${x}px, ${y - offset}px) translate(${shift}%, -100%)`;
  }
}

/**
 * The edge counterpart to React Flow's `NodeToolbar` (which @xyflow/react
 * 12.4 ships no edge equivalent of): renders its children next to an
 * edge's label anchor ({@link edgeAnchorPoint}) at SCREEN scale — readable
 * at any zoom, tracking the edge through pan, zoom, drag and relayout.
 *
 * Portalled into the same `.react-flow__renderer` layer `NodeToolbar` uses,
 * so it never touches edge geometry, the SVG, or the ELK layout. Must be
 * rendered inside a `<ReactFlow>`.
 */
export function EdgeToolbar({
  edgeId,
  isVisible,
  position = Position.Top,
  offset = 10,
  align = "center",
  className,
  style,
  children,
  ...rest
}: EdgeToolbarProps) {
  const anchor = useStore(
    useCallback(
      (state: ReactFlowState) => {
        const edge = state.edgeLookup.get(edgeId);
        return edgeAnchorPoint(
          edge,
          edge ? state.nodeLookup.get(edge.source) : undefined,
          edge ? state.nodeLookup.get(edge.target) : undefined,
        );
      },
      [edgeId],
    ),
    samePoint,
  );
  const selected = useStore(
    useCallback((state: ReactFlowState) => !!state.edgeLookup.get(edgeId)?.selected, [edgeId]),
  );
  const transform = useStore(transformSelector);
  const renderer = useStore(rendererSelector);

  if (!(isVisible ?? selected) || !anchor || !renderer) return null;

  return createPortal(
    <div
      {...rest}
      data-id={edgeId}
      className={cn("react-flow__edge-toolbar", className)}
      style={{
        position: "absolute",
        transform: edgeToolbarTransform(anchor, transform, position, offset, align),
        zIndex: EDGE_TOOLBAR_Z_INDEX,
        ...style,
      }}
    >
      {children}
    </div>,
    renderer,
  );
}
