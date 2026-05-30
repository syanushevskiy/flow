import { useCallback, useEffect, useRef, useState } from "react";
import { useReactFlow, useUpdateNodeInternals } from "@xyflow/react";
import { applyElkLayout } from "com.db.tws.xsight.flow.core";
import {
  capturePristine,
  flowState,
  setEdgeRoutings,
  setNodePositions,
} from "../stores/flow.store";
import { captureInitialLayout, layoutState } from "../stores/layout.store";
import { setLayoutReady } from "../stores/render-gate.store";
import { uiPrefsState } from "../stores/ui-prefs.store";
import { computeLayoutOverrides } from "../stores/layout-overrides";

const FIT_VIEW_DURATION_MS = 400;

/**
 * Two `requestAnimationFrame` ticks — React Flow needs a paint cycle to
 * measure the freshly-mounted nodes' handle positions before `fitView`
 * reads their bbox, otherwise the camera lands on stale geometry.
 */
function afterReactFlowMeasure(fn: () => void): void {
  requestAnimationFrame(() => requestAnimationFrame(fn));
}

/**
 * Why a layout is being run. The engine inspects this to decide which
 * post-layout chrome fires.
 */
export type LayoutReason = "initial" | "document-loaded" | "direction-change" | "prefs-change";

/** Reasons that warrant re-measuring handles + refitting the viewport. */
const NEEDS_REFIT: Record<LayoutReason, boolean> = {
  initial: false, // React Flow's `fitView` prop handles the very first mount.
  "document-loaded": true,
  "direction-change": true,
  "prefs-change": false,
};

/** Reasons that mark the new layout as the "pristine" baseline. */
const NEEDS_PRISTINE_CAPTURE: Record<LayoutReason, boolean> = {
  initial: true,
  "document-loaded": true,
  "direction-change": false,
  "prefs-change": false,
};

export interface UseLayoutEngineReturn {
  /** `true` while an ELK invocation is in flight. */
  pending: boolean;
  /** Lay out the current flow now. Reads live proxy state — no closure traps. */
  runLayout: (reason: LayoutReason) => Promise<void>;
}

/**
 * Single source of truth for "lay out the current flow." Reads all
 * inputs (nodes, edges, prefs) directly from the valtio proxies at the
 * moment of execution — never from snapshots or memoised closures — so
 * a synchronous trigger like `flowEvents.emit("document-loaded")`
 * fired from inside `syncFromIframe` sees the freshly-applied state.
 *
 * Callers say *why* a layout is happening; the engine picks the
 * post-layout chrome (fitView, updateNodeInternals, pristine capture)
 * from {@link NEEDS_REFIT} / {@link NEEDS_PRISTINE_CAPTURE}.
 *
 * **Race protection**: each invocation takes a monotonically increasing
 * token; if a newer `runLayout` started while this one was awaiting
 * ELK, the older write-back is dropped. Prevents stale results
 * clobbering newer ones when (e.g.) the user toggles direction
 * mid-document-load.
 */
export function useLayoutEngine(): UseLayoutEngineReturn {
  const [pending, setPending] = useState(false);
  const mountedRef = useRef(true);
  const tokenRef = useRef(0);
  const { fitView } = useReactFlow();
  const updateNodeInternals = useUpdateNodeInternals();

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  const runLayout = useCallback(
    async (reason: LayoutReason): Promise<void> => {
      if (flowState.nodes.length === 0) return;
      const myToken = ++tokenRef.current;
      const direction = layoutState.direction;
      const nodeSpacing = layoutState.nodeSpacing;
      const edgeRouting = layoutState.edgeRouting;
      const ringType = uiPrefsState.ringType;
      const overrides = computeLayoutOverrides({
        nodes: flowState.nodes,
        direction,
        globalRingType: ringType,
      });
      setPending(true);
      try {
        const { nodes, edgeRoutings } = await applyElkLayout(
          flowState.nodes,
          flowState.edges,
          direction,
          {
            nodeSpacing,
            edgeRouting,
            nodeHeightOverrides: overrides.heightOverrides,
            nodeWidthOverrides: overrides.widthOverrides,
            nodeBodyOffsets: overrides.bodyOffsets,
            nodeMargins: overrides.margins,
          },
        );
        // Race guard: a newer layout was kicked off while we awaited;
        // drop this stale write so the newer one wins.
        if (myToken !== tokenRef.current || !mountedRef.current) return;
        setNodePositions(nodes);
        setEdgeRoutings(edgeRoutings);
        // Positions are committed — reveal the nodes. The first render React
        // Flow sees is already at the final geometry, so a fresh document
        // mounts each node exactly once (no pre-layout flash → jump).
        setLayoutReady(true);
        if (NEEDS_PRISTINE_CAPTURE[reason]) {
          capturePristine();
          captureInitialLayout();
        }
        if (NEEDS_REFIT[reason]) {
          updateNodeInternals(flowState.nodes.map((n) => n.id));
          afterReactFlowMeasure(() => {
            // Guard again — between the deferral and now the engine
            // may have torn down or started a newer layout.
            if (mountedRef.current && myToken === tokenRef.current) {
              fitView({ duration: FIT_VIEW_DURATION_MS, padding: 0.2 });
            }
          });
        }
      } finally {
        if (mountedRef.current) setPending(false);
      }
    },
    [fitView, updateNodeInternals],
  );

  return { pending, runLayout };
}
