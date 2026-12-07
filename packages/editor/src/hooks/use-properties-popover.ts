import { useCallback, useEffect, useMemo } from "react";
import { useStoreApi, type ReactFlowState } from "@xyflow/react";
import type { FixedLayoutNode, FlowEdge } from "com.db.tws.xsight.flow.api";
import {
  chooseAnchorPlacement,
  edgeAnchorPoint,
  type AnchorPlacement,
  type AnchorRect,
  type PanelSize,
} from "com.db.tws.xsight.flow.components";
import { useEditor } from "./use-editor";
import { useInternalFlow } from "./use-flow";
import { resetSelection } from "../stores/selection.store";

/**
 * Default width of the popover, in rem — 800px at the browser's default
 * 16px root size, scaling with the user's font-size setting. The panel's
 * class (`w-[50rem]`) must say the same.
 */
export const PROPERTIES_POPOVER_WIDTH_REM = 50;
/** The size the expand toggle grows the popover to — never past the canvas. */
export const PROPERTIES_POPOVER_EXPANDED_SIZE: PanelSize = { width: 1200, height: 800 };
/** Gap between a node's box and the popover, in screen px. */
export const NODE_POPOVER_OFFSET = 12;
/**
 * Gap between an edge's anchor point and the popover. The anchor is the
 * centre of the edge's label pill, so this also has to clear the pill.
 */
export const EDGE_POPOVER_OFFSET = 20;

/** Clearance kept between a resized/expanded popover and the canvas edges, in px. */
const CANVAS_MARGIN = 8;

/** Marks the popover root so the outside-press check can recognise it. */
export const PROPERTIES_POPOVER_ATTR = "data-properties-popover";

export type PropertiesPopoverTarget =
  | { kind: "node"; id: string; node: FixedLayoutNode; title: string; subtitle: string }
  | { kind: "edge"; id: string; edge: FlowEdge; title: string; subtitle: string };

const DEFAULT_PLACEMENT: AnchorPlacement = { side: "bottom", align: "center", maxHeight: 480 };

const nodeName = (node: FixedLayoutNode | undefined, fallback: string): string =>
  node?.title || fallback;

/** {@link PROPERTIES_POPOVER_WIDTH_REM} in px, at the document's root font size. */
function popoverWidthPx(): number {
  const rootFontSize =
    typeof window === "undefined"
      ? Number.NaN
      : Number.parseFloat(window.getComputedStyle(document.documentElement).fontSize);
  return PROPERTIES_POPOVER_WIDTH_REM * (Number.isFinite(rootFontSize) ? rootFontSize : 16);
}

/**
 * Screen-space rect of what the popover attaches to, relative to the
 * canvas container (the space `NodeToolbar` positions in). An edge
 * anchors at a single point — its label anchor.
 */
function anchorRect(state: ReactFlowState, kind: "node" | "edge", id: string): AnchorRect | null {
  const [tx, ty, zoom] = state.transform;
  if (kind === "node") {
    const node = state.nodeLookup.get(id);
    if (!node) return null;
    const { x, y } = node.internals.positionAbsolute;
    return {
      x: x * zoom + tx,
      y: y * zoom + ty,
      width: (node.measured.width ?? 0) * zoom,
      height: (node.measured.height ?? 0) * zoom,
    };
  }
  const edge = state.edgeLookup.get(id);
  const point = edgeAnchorPoint(
    edge,
    edge ? state.nodeLookup.get(edge.source) : undefined,
    edge ? state.nodeLookup.get(edge.target) : undefined,
  );
  return point ? { x: point.x * zoom + tx, y: point.y * zoom + ty, width: 0, height: 0 } : null;
}

/** The canvas element the popover belongs to (focus returns here on close). */
function anchorElement(state: ReactFlowState, kind: "node" | "edge", id: string) {
  // Compare the attribute rather than build a `[data-id="…"]` selector, so
  // host-authored ids with quotes/brackets need no escaping.
  const candidates = state.domNode?.querySelectorAll<HTMLElement | SVGElement>(
    `.react-flow__${kind}`,
  );
  return Array.from(candidates ?? []).find((el) => el.getAttribute("data-id") === id) ?? null;
}

/**
 * All the logic behind the Properties popover — the form that opens right
 * next to the selected node or edge, in every mode: editable in edit mode,
 * read-only otherwise (same fields, all disabled, no Save / Cancel).
 *
 * - **Target** — the single-selection store's node/edge.
 * - **Read-only** — `true` outside edit mode.
 * - **Placement** — side / alignment / height budget, decided once each
 *   time a different element opens (see `chooseAnchorPlacement`). It is
 *   deliberately not recomputed while the canvas pans: a panel that flips
 *   sides under the pointer is worse than one that scrolls off-screen.
 * - **Dismissal** — Escape, the × / Cancel buttons and Save `close()` the
 *   popover and hand focus back to the element on the canvas; pressing
 *   anywhere outside the canvas (toolbar, host chrome) or on a node's
 *   context chip `dismiss()`es it without moving focus. Presses on the
 *   canvas itself are left to React Flow: a pane click deselects (closes),
 *   another node/edge click moves the popover there.
 *
 * Must be called inside a `ReactFlowProvider`.
 */
export function usePropertiesPopover() {
  const { selectedNodeId, selectedEdgeId, mode } = useEditor();
  const { nodes, edges } = useInternalFlow();
  const store = useStoreApi();

  const readOnly = mode !== "edit";

  const target = useMemo((): PropertiesPopoverTarget | null => {
    if (selectedNodeId) {
      const node = nodes.find((n) => n.id === selectedNodeId);
      return node
        ? {
            kind: "node",
            id: node.id,
            node,
            title: readOnly ? "Node properties" : "Edit node",
            subtitle: nodeName(node, node.id),
          }
        : null;
    }
    if (selectedEdgeId) {
      const edge = edges.find((e) => e.id === selectedEdgeId);
      if (!edge) return null;
      const source = nodes.find((n) => n.id === edge.source);
      const targetNode = nodes.find((n) => n.id === edge.target);
      return {
        kind: "edge",
        id: edge.id,
        edge,
        title: readOnly ? "Edge properties" : "Edit edge",
        subtitle: `${nodeName(source, edge.source)} → ${nodeName(targetNode, edge.target)}`,
      };
    }
    return null;
  }, [readOnly, selectedNodeId, selectedEdgeId, nodes, edges]);

  const kind = target?.kind ?? null;
  const id = target?.id ?? null;

  // Read the React Flow store imperatively, once per opened element — see
  // "Placement" above for why this must not subscribe to the viewport.
  const { placement, maxSize } = useMemo((): {
    placement: AnchorPlacement;
    maxSize: PanelSize | undefined;
  } => {
    if (!kind || !id) return { placement: DEFAULT_PLACEMENT, maxSize: undefined };
    const state = store.getState();
    const rect = anchorRect(state, kind, id);
    if (!rect || !state.width || !state.height) {
      return { placement: DEFAULT_PLACEMENT, maxSize: undefined };
    }
    // The form is never wider than the canvas — not when it opens, not
    // when it is resized or expanded.
    const maxSize = {
      width: state.width - 2 * CANVAS_MARGIN,
      height: state.height - 2 * CANVAS_MARGIN,
    };
    return {
      placement: chooseAnchorPlacement(
        rect,
        { width: state.width, height: state.height },
        {
          panelWidth: Math.min(popoverWidthPx(), maxSize.width),
          offset: kind === "node" ? NODE_POPOVER_OFFSET : EDGE_POPOVER_OFFSET,
        },
      ),
      maxSize,
    };
  }, [kind, id, store]);

  /** Close and hand focus back to the edited element (Escape / × / Cancel / Save). */
  const close = useCallback(() => {
    const element = kind && id ? anchorElement(store.getState(), kind, id) : null;
    resetSelection();
    element?.focus({ preventScroll: true });
  }, [kind, id, store]);

  const isOpen = target !== null;
  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      // A Radix layer above us (search dialog, discard dialog) consumes its
      // own Escape with preventDefault — then it is not ours to handle.
      if (e.key !== "Escape" || e.defaultPrevented) return;
      close();
    };
    const onPointerDown = (e: PointerEvent) => {
      const element = e.target instanceof Element ? e.target : null;
      if (!element || element.closest(`[${PROPERTIES_POPOVER_ATTR}]`)) return;
      // The context chip and a node's action buttons stop propagation, so
      // React Flow never sees those presses — close here, or the chip's
      // preview / the Actions menu would open under the form.
      const onNodeUi = element.closest("[data-context-ui], [data-node-actions]") !== null;
      if (!onNodeUi && element.closest(".react-flow")) return;
      resetSelection();
    };
    document.addEventListener("keydown", onKeyDown);
    document.addEventListener("pointerdown", onPointerDown, true);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.removeEventListener("pointerdown", onPointerDown, true);
    };
  }, [isOpen, close]);

  return { target, readOnly, placement, maxSize, close };
}
