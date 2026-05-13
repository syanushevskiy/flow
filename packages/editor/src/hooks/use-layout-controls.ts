import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useSnapshot } from "valtio";
import { useReactFlow, useUpdateNodeInternals } from "@xyflow/react";
import { applyElkLayout } from "com.db.tws.xsight.flow.core";
import { computeAppendixHeights } from "com.db.tws.xsight.flow.components";
import { flowState, setNodePositions, capturePristine } from "../stores/flow.store";
import {
  layoutState,
  captureInitialLayout,
  setDirection as setLayoutDirection,
  setNodeSpacing as setLayoutNodeSpacing,
} from "../stores/layout.store";

const FIT_VIEW_DURATION_MS = 400;

function deferTwoFrames(fn: () => void) {
  requestAnimationFrame(() => requestAnimationFrame(fn));
}

/**
 * Reads layout direction + node spacing from {@link layoutState}, runs
 * ELK whenever direction, spacing, or the node set changes, writes the
 * resulting positions back to the flow store, asks React Flow to
 * re-measure each node's handle positions on direction change, and
 * fits the viewport after a direction toggle.
 *
 * **Appendix-aware layout (pre-reserved policy)**: the layout always
 * reserves room for the appendix of every node whose `data` contains
 * appendix entries — regardless of whether the appendix is currently
 * visible. Toggling appendix visibility is purely presentational and
 * never restructures the layout, so the canvas stays stable across
 * user toggles. The trade-off (nodes with entries always have a
 * reserved gap below them) is a deliberate UX choice; see
 * doc/architecture.md.
 */
export function useLayoutControls() {
  const flowSnap = useSnapshot(flowState);
  const layoutSnap = useSnapshot(layoutState);
  const { fitView } = useReactFlow();
  const updateNodeInternals = useUpdateNodeInternals();
  const [pending, setPending] = useState(false);
  const initialAppliedRef = useRef(false);
  const lastAppliedDirectionRef = useRef(layoutSnap.direction);
  const lastAppliedSpacingRef = useRef(layoutSnap.nodeSpacing);
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  // Pre-reserved appendix heights — pure function of the node set. Same
  // input → same map regardless of toggle state.
  const appendixHeights = useMemo(() => computeAppendixHeights(flowSnap.nodes), [flowSnap.nodes]);

  const runLayout = useCallback(
    async (nextDirection: typeof layoutSnap.direction, nextSpacing: number) => {
      if (flowState.nodes.length === 0) return;
      setPending(true);
      try {
        const positioned = await applyElkLayout(flowState.nodes, flowState.edges, nextDirection, {
          nodeSpacing: nextSpacing,
          nodeHeightOverrides: appendixHeights,
        });
        setNodePositions(positioned);
      } finally {
        setPending(false);
      }
    },
    [appendixHeights],
  );

  const onDirectionChange = useCallback((next: typeof layoutSnap.direction) => {
    setLayoutDirection(next);
  }, []);

  const onNodeSpacingChange = useCallback((next: number) => {
    setLayoutNodeSpacing(next);
  }, []);

  // First auto-layout on data load — captures pristine + initial layout snapshot.
  useEffect(() => {
    if (initialAppliedRef.current || flowSnap.nodes.length === 0) return;
    initialAppliedRef.current = true;
    lastAppliedDirectionRef.current = layoutState.direction;
    lastAppliedSpacingRef.current = layoutState.nodeSpacing;
    void runLayout(layoutState.direction, layoutState.nodeSpacing).then(() => {
      if (!mountedRef.current) return;
      capturePristine();
      captureInitialLayout();
    });
    // run-once on first node load — initialAppliedRef guards re-entry;
    // direction / spacing changes are handled by the effect below.
  }, [flowSnap.nodes.length, runLayout]);

  // Re-layout whenever direction or spacing changes.
  useEffect(() => {
    if (!initialAppliedRef.current) return;
    if (
      lastAppliedDirectionRef.current === layoutSnap.direction &&
      lastAppliedSpacingRef.current === layoutSnap.nodeSpacing
    ) {
      return;
    }
    const directionChanged = lastAppliedDirectionRef.current !== layoutSnap.direction;
    lastAppliedDirectionRef.current = layoutSnap.direction;
    lastAppliedSpacingRef.current = layoutSnap.nodeSpacing;
    void runLayout(layoutSnap.direction, layoutSnap.nodeSpacing).then(() => {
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
    });
  }, [layoutSnap.direction, layoutSnap.nodeSpacing, runLayout, fitView, updateNodeInternals]);

  return {
    direction: layoutSnap.direction,
    onDirectionChange,
    nodeSpacing: layoutSnap.nodeSpacing,
    onNodeSpacingChange,
    pending,
  };
}
