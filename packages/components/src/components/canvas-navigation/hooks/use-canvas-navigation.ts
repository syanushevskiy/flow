import { useEffect, useRef } from "react";
import { useReactFlow, useStore, useViewport, type ReactFlowState } from "@xyflow/react";
import {
  isOwnedByFocus,
  navigationActionFor,
  type NavigationAction,
} from "../navigation-shortcuts";

/** How long a zoom / fit animates, in ms. */
const ZOOM_DURATION = 300;
/** Padding around the flow when fitting it — the same the canvas opens with. */
const FIT_PADDING = 0.2;
/**
 * Zoom to selection never magnifies past this: fitting a single node would
 * otherwise blow it up to the maximum zoom.
 */
const SELECTION_MAX_ZOOM = 1.25;

/**
 * The selected nodes plus both ends of every selected edge, as a JSON
 * array — a string, so the store subscription only re-renders when the
 * selection itself changes.
 */
const selectionKey = (state: ReactFlowState): string => {
  const ids = new Set<string>();
  for (const node of state.nodes) if (node.selected) ids.add(node.id);
  for (const edge of state.edges) {
    if (!edge.selected) continue;
    ids.add(edge.source);
    ids.add(edge.target);
  }
  return JSON.stringify([...ids]);
};

export interface UseCanvasNavigationOptions {
  /** Flips the minimap — also bound to `M`. Omitted: no minimap shortcut. */
  onToggleMinimap?: () => void;
  /** Listen for the keyboard shortcuts (see `NAVIGATION_SHORTCUTS`). Default `true`. */
  shortcuts?: boolean;
}

/**
 * Everything behind the canvas's navigation bar: the zoom level, the zoom
 * and fit actions, zoom to selection (the selected nodes, and both ends
 * of a selected edge), and their keyboard shortcuts — ignored while the
 * key belongs to what has focus (a field, a menu, the Properties form).
 *
 * Must be called inside a `ReactFlowProvider`.
 */
export function useCanvasNavigation({
  onToggleMinimap,
  shortcuts = true,
}: UseCanvasNavigationOptions = {}) {
  const { zoom } = useViewport();
  const flow = useReactFlow();
  const selection = useStore(selectionKey);
  const selectedIds = JSON.parse(selection) as string[];

  const zoomIn = () => void flow.zoomIn({ duration: ZOOM_DURATION });
  const zoomOut = () => void flow.zoomOut({ duration: ZOOM_DURATION });
  const zoomToActualSize = () => void flow.zoomTo(1, { duration: ZOOM_DURATION });
  const zoomToFit = () => void flow.fitView({ duration: ZOOM_DURATION, padding: FIT_PADDING });
  const zoomToSelection =
    selectedIds.length === 0
      ? undefined
      : () =>
          void flow.fitView({
            nodes: selectedIds.map((id) => ({ id })),
            duration: ZOOM_DURATION,
            padding: FIT_PADDING,
            maxZoom: SELECTION_MAX_ZOOM,
          });

  const actions: Record<NavigationAction, (() => void) | undefined> = {
    zoomIn,
    zoomOut,
    zoomToActualSize,
    zoomToFit,
    zoomToSelection,
    toggleMinimap: onToggleMinimap,
  };

  // The listener is installed once; it always runs the latest actions.
  const latest = useRef(actions);
  latest.current = actions;

  useEffect(() => {
    if (!shortcuts) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.defaultPrevented || e.repeat || isOwnedByFocus(e.target)) return;
      const name = navigationActionFor(e);
      const action = name ? latest.current[name] : undefined;
      if (!action) return;
      e.preventDefault();
      action();
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [shortcuts]);

  return {
    /** Current zoom as a whole percentage, e.g. `103`. */
    zoomPercent: Math.round(zoom * 100),
    zoomIn,
    zoomOut,
    zoomToActualSize,
    zoomToFit,
    /** `undefined` while nothing is selected. */
    zoomToSelection,
  };
}
