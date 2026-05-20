import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useSnapshot } from "valtio";
import { useReactFlow, useUpdateNodeInternals } from "@xyflow/react";
import {
  applyElkLayout,
  NODE_WIDTH,
  NODE_HEIGHT,
  type EdgeRouting,
} from "com.db.tws.xsight.flow.core";
import { computeAppendixBounds, computeRingBounds } from "com.db.tws.xsight.flow.components";
import {
  flowState,
  setNodePositions,
  setEdgeRoutings,
  capturePristine,
} from "../stores/flow.store";
import {
  layoutState,
  captureInitialLayout,
  setDirection as setLayoutDirection,
  setNodeSpacing as setLayoutNodeSpacing,
  setEdgeRouting as setLayoutEdgeRouting,
} from "../stores/layout.store";
import {
  uiPrefsState,
  setRingType as setUiRingType,
  setDarkMode as setUiDarkMode,
} from "../stores/ui-prefs.store";
import type { RingType } from "com.db.tws.xsight.flow.api";

const FIT_VIEW_DURATION_MS = 400;

function deferTwoFrames(fn: () => void) {
  requestAnimationFrame(() => requestAnimationFrame(fn));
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

/**
 * Reads layout direction, node spacing, and edge-routing mode from
 * {@link layoutState}, runs ELK whenever any of those change (or the node set
 * changes), writes the resulting positions and edge sections back to the flow
 * store, asks React Flow to re-measure each node's handle positions on
 * direction change, and fits the viewport after a direction toggle.
 *
 * **Combined bbox inflation** — two layers stack into the ELK bbox:
 *
 *  1. **Ring inflation** (`computeRingBounds`): outer-ring nodes get
 *     `2 * RING_GAP` added to both width and height so ELK's per-edge
 *     port aligns with React Flow's handle position (handles are
 *     pushed `RING_GAP` outside the node body for outer rings).
 *  2. **Appendix inflation** (`computeAppendixBounds`): nodes whose
 *     `data` contains appendix entries reserve room for the panel on
 *     the axis perpendicular to the layout direction so siblings don't
 *     visually collide with the appendix.
 *
 * Both maps are summed; absent nodes stay at the base bbox.
 *
 * Visibility of the appendix is purely presentational and never
 * restructures the layout — toggling appendix on/off does not re-run
 * ELK. Appendices render above the edges SVG layer, so any edge that
 * happens to cross an appendix area is covered by the panel without
 * extra z-index work.
 */
export function useLayoutControls() {
  const flowSnap = useSnapshot(flowState);
  const layoutSnap = useSnapshot(layoutState);
  const uiPrefsSnap = useSnapshot(uiPrefsState);
  const { fitView } = useReactFlow();
  const updateNodeInternals = useUpdateNodeInternals();
  const [pending, setPending] = useState(false);
  const initialAppliedRef = useRef(false);
  const lastAppliedDirectionRef = useRef(layoutSnap.direction);
  const lastAppliedSpacingRef = useRef(layoutSnap.nodeSpacing);
  const lastAppliedRoutingRef = useRef(layoutSnap.edgeRouting);
  const lastAppliedRingTypeRef = useRef(uiPrefsSnap.ringType);
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  // Per-node ELK bbox inflation + body offsets. Two contributions stack:
  // (1) ring inflation so outer-ring nodes' bbox includes the ring on
  //     every side and ELK ports land at the actual handle position,
  // (2) appendix inflation so siblings clear the appendix panel.
  // Re-derives when nodes change, layout direction flips, or the global
  // ring type override changes.
  const bboxOverrides = useMemo(() => {
    const ring = computeRingBounds({
      nodes: flowSnap.nodes,
      globalRingType: uiPrefsSnap.ringType,
    });
    const appendix = computeAppendixBounds({
      nodes: flowSnap.nodes,
      direction: layoutSnap.direction,
      nodeWidth: NODE_WIDTH,
      nodeHeight: NODE_HEIGHT,
    });
    return {
      widthOverrides: mergeOverrides(ring.widthOverrides, appendix.widthOverrides),
      heightOverrides: mergeOverrides(ring.heightOverrides, appendix.heightOverrides),
      bodyOffsets: ring.bodyOffsets,
    };
  }, [flowSnap.nodes, layoutSnap.direction, uiPrefsSnap.ringType]);

  const runLayout = useCallback(
    async (
      nextDirection: typeof layoutSnap.direction,
      nextSpacing: number,
      nextRouting: EdgeRouting,
    ) => {
      if (flowState.nodes.length === 0) return;
      setPending(true);
      try {
        const { nodes: positioned, edgeRoutings } = await applyElkLayout(
          flowState.nodes,
          flowState.edges,
          nextDirection,
          {
            nodeSpacing: nextSpacing,
            edgeRouting: nextRouting,
            nodeHeightOverrides: bboxOverrides.heightOverrides,
            nodeWidthOverrides: bboxOverrides.widthOverrides,
            nodeBodyOffsets: bboxOverrides.bodyOffsets,
          },
        );
        setNodePositions(positioned);
        setEdgeRoutings(edgeRoutings);
      } finally {
        setPending(false);
      }
    },
    [bboxOverrides],
  );

  const onDirectionChange = useCallback((next: typeof layoutSnap.direction) => {
    setLayoutDirection(next);
  }, []);

  const onNodeSpacingChange = useCallback((next: number) => {
    setLayoutNodeSpacing(next);
  }, []);

  const onEdgeRoutingChange = useCallback((next: EdgeRouting) => {
    setLayoutEdgeRouting(next);
  }, []);

  const onRingTypeChange = useCallback((next: RingType) => {
    setUiRingType(next);
  }, []);

  const onDarkModeChange = useCallback((next: boolean) => {
    setUiDarkMode(next);
  }, []);

  // First auto-layout on data load — captures pristine + initial layout snapshot.
  useEffect(() => {
    if (initialAppliedRef.current || flowSnap.nodes.length === 0) return;
    initialAppliedRef.current = true;
    lastAppliedDirectionRef.current = layoutState.direction;
    lastAppliedSpacingRef.current = layoutState.nodeSpacing;
    lastAppliedRoutingRef.current = layoutState.edgeRouting;
    lastAppliedRingTypeRef.current = uiPrefsState.ringType;
    void runLayout(layoutState.direction, layoutState.nodeSpacing, layoutState.edgeRouting).then(
      () => {
        if (!mountedRef.current) return;
        capturePristine();
        captureInitialLayout();
      },
    );
    // run-once on first node load — initialAppliedRef guards re-entry;
    // direction / spacing / routing / ringType changes are handled below.
  }, [flowSnap.nodes.length, runLayout]);

  // Re-layout whenever direction, spacing, edge routing, or the global
  // ring-type override changes. Ring-type matters because outer-ring
  // nodes inflate the ELK bbox to align with the handle position; a
  // global flip to "inset" removes that inflation everywhere.
  useEffect(() => {
    if (!initialAppliedRef.current) return;
    if (
      lastAppliedDirectionRef.current === layoutSnap.direction &&
      lastAppliedSpacingRef.current === layoutSnap.nodeSpacing &&
      lastAppliedRoutingRef.current === layoutSnap.edgeRouting &&
      lastAppliedRingTypeRef.current === uiPrefsSnap.ringType
    ) {
      return;
    }
    const directionChanged = lastAppliedDirectionRef.current !== layoutSnap.direction;
    lastAppliedDirectionRef.current = layoutSnap.direction;
    lastAppliedSpacingRef.current = layoutSnap.nodeSpacing;
    lastAppliedRoutingRef.current = layoutSnap.edgeRouting;
    lastAppliedRingTypeRef.current = uiPrefsSnap.ringType;
    void runLayout(layoutSnap.direction, layoutSnap.nodeSpacing, layoutSnap.edgeRouting).then(
      () => {
        if (!mountedRef.current) return;
        if (directionChanged) {
          // Handles re-render on the next paint with the new Position; ask
          // React Flow to re-measure them so edges attach to the new sides
          // instead of the cached old positions.
          updateNodeInternals(flowState.nodes.map((n) => n.id));
          deferTwoFrames(() => {
            if (!mountedRef.current) return;
            fitView({ duration: FIT_VIEW_DURATION_MS, padding: 0.2 });
          });
        }
      },
    );
  }, [
    layoutSnap.direction,
    layoutSnap.nodeSpacing,
    layoutSnap.edgeRouting,
    uiPrefsSnap.ringType,
    runLayout,
    fitView,
    updateNodeInternals,
  ]);

  return {
    direction: layoutSnap.direction,
    onDirectionChange,
    nodeSpacing: layoutSnap.nodeSpacing,
    onNodeSpacingChange,
    edgeRouting: layoutSnap.edgeRouting,
    onEdgeRoutingChange,
    ringType: uiPrefsSnap.ringType,
    onRingTypeChange,
    darkMode: uiPrefsSnap.darkMode,
    onDarkModeChange,
    pending,
  };
}
