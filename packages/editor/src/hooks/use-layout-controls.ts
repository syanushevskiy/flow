import { useEffect, useRef } from "react";
import { useSnapshot } from "valtio";
import type { EdgeRouting, LayoutDirection } from "com.db.tws.xsight.flow.core";
import type { RingType } from "com.db.tws.xsight.flow.api";
import { flowState } from "../stores/flow.store";
import { layoutState, setDirection, setEdgeRouting, setNodeSpacing } from "../stores/layout.store";
import {
  setCometAnimation,
  setDarkMode,
  setRingType,
  setShowMinimap,
  setWaveSize,
  uiPrefsState,
} from "../stores/ui-prefs.store";
import { flowEvents } from "../stores/flow-events";
import { useLayoutEngine } from "./use-layout-engine";

/**
 * Snapshot of the values that, when changed, warrant a re-layout. The
 * orchestration ref holds the *most recently applied* signature so the
 * three trigger effects (initial / document-loaded / prefs-change) can
 * cheaply decide whether to re-run ELK or not — and the
 * document-loaded path can pre-record the new signature *before* the
 * prefs effect fires, suppressing a duplicate run.
 */
interface Orchestration {
  initialApplied: boolean;
  direction: LayoutDirection | null;
  nodeSpacing: number | null;
  edgeRouting: EdgeRouting | null;
  ringType: RingType | null;
}

const initialOrch = (): Orchestration => ({
  initialApplied: false,
  direction: null,
  nodeSpacing: null,
  edgeRouting: null,
  ringType: null,
});

const currentSignature = (): Omit<Orchestration, "initialApplied"> => ({
  direction: layoutState.direction,
  nodeSpacing: layoutState.nodeSpacing,
  edgeRouting: layoutState.edgeRouting,
  ringType: uiPrefsState.ringType,
});

/**
 * Trailing-debounce for the node-spacing slider — a continuous control that
 * fires a value per drag tick. Without it every tick re-runs (main-thread)
 * ELK + a full graph rebuild; with it a drag triggers one layout on settle.
 * Discrete controls (direction, edge routing, ring type) stay immediate.
 */
const SPACING_DEBOUNCE_MS = 150;

/**
 * Read+write surface for the layout panel + the orchestration that
 * decides when to re-run ELK. Three triggers — initial load, fresh
 * document, pref change — coordinate via a single
 * {@link Orchestration} ref (whole-object replace, atomic update — no
 * "did I forget to update one of five refs?" class of bug).
 *
 * Actual layout work lives in {@link useLayoutEngine}; this hook only
 * orchestrates *when* the engine runs. Setters are returned directly
 * (no `useCallback` passthroughs) so the consumer can wire them to
 * controls without per-render allocation churn.
 *
 * Inputs that warrant a re-layout:
 *  - new document loaded (`flowEvents` "document-loaded") → engine
 *    reason `"document-loaded"` — fit + re-measure + capture pristine
 *  - direction toggled → reason `"direction-change"` — fit + re-measure
 *  - spacing / edge routing / ring type toggled → reason
 *    `"prefs-change"` — re-layout only, no chrome
 *
 * Dark mode, the animation toggle, the wave-size slider and the minimap
 * toggle do NOT trigger re-layout (purely visual).
 */
export function useLayoutControls() {
  const layoutSnap = useSnapshot(layoutState);
  const uiPrefsSnap = useSnapshot(uiPrefsState);
  const flowSnap = useSnapshot(flowState);
  const { pending, runLayout } = useLayoutEngine();
  const orchRef = useRef<Orchestration>(initialOrch());
  const spacingTimerRef = useRef<number | undefined>(undefined);
  const clearSpacingTimer = () => {
    if (spacingTimerRef.current !== undefined) {
      window.clearTimeout(spacingTimerRef.current);
      spacingTimerRef.current = undefined;
    }
  };
  // Drop any pending spacing layout on unmount.
  useEffect(() => clearSpacingTimer, []);

  // 1. Initial layout — runs once when nodes first appear. React Flow's
  // `fitView` prop handles the first camera fit; we just lay out and
  // capture the pristine baseline.
  useEffect(() => {
    if (orchRef.current.initialApplied || flowSnap.nodes.length === 0) return;
    orchRef.current = { initialApplied: true, ...currentSignature() };
    void runLayout("initial");
  }, [flowSnap.nodes.length, runLayout]);

  // 2. Fresh document — syncFromIframe just applied a new FLOW_DATA.
  // Update the signature synchronously BEFORE awaiting layout so the
  // prefs effect below sees no change and doesn't fire a second run.
  useEffect(() => {
    return flowEvents.on("document-loaded", () => {
      if (!orchRef.current.initialApplied || flowState.nodes.length === 0) return;
      // A fresh document supersedes any in-flight spacing debounce.
      clearSpacingTimer();
      orchRef.current = { initialApplied: true, ...currentSignature() };
      void runLayout("document-loaded");
    });
  }, [runLayout]);

  // 3. Pref change — user toggled a control. Skip when the signature
  // already matches (the document-loaded path syncs the signature
  // before this effect runs).
  useEffect(() => {
    if (!orchRef.current.initialApplied) return;
    const prev = orchRef.current;
    const sig = currentSignature();
    if (
      sig.direction === prev.direction &&
      sig.nodeSpacing === prev.nodeSpacing &&
      sig.edgeRouting === prev.edgeRouting &&
      sig.ringType === prev.ringType
    ) {
      return;
    }
    const directionChanged = sig.direction !== prev.direction;
    // Only the node-spacing slider is a continuous control worth debouncing;
    // a change to anything else (or alongside it) re-layouts immediately.
    const spacingOnly =
      !directionChanged &&
      sig.nodeSpacing !== prev.nodeSpacing &&
      sig.edgeRouting === prev.edgeRouting &&
      sig.ringType === prev.ringType;
    orchRef.current = { initialApplied: true, ...sig };
    clearSpacingTimer();
    if (directionChanged) {
      void runLayout("direction-change");
    } else if (spacingOnly) {
      spacingTimerRef.current = window.setTimeout(() => {
        spacingTimerRef.current = undefined;
        void runLayout("prefs-change");
      }, SPACING_DEBOUNCE_MS);
    } else {
      void runLayout("prefs-change");
    }
  }, [
    layoutSnap.direction,
    layoutSnap.nodeSpacing,
    layoutSnap.edgeRouting,
    uiPrefsSnap.ringType,
    runLayout,
  ]);

  return {
    direction: layoutSnap.direction,
    onDirectionChange: setDirection,
    nodeSpacing: layoutSnap.nodeSpacing,
    onNodeSpacingChange: setNodeSpacing,
    edgeRouting: layoutSnap.edgeRouting,
    onEdgeRoutingChange: setEdgeRouting,
    ringType: uiPrefsSnap.ringType,
    onRingTypeChange: setRingType,
    darkMode: uiPrefsSnap.darkMode,
    onDarkModeChange: setDarkMode,
    cometAnimation: uiPrefsSnap.cometAnimation,
    onCometAnimationChange: setCometAnimation,
    waveSize: uiPrefsSnap.waveSize,
    onWaveSizeChange: setWaveSize,
    showMinimap: uiPrefsSnap.showMinimap,
    onShowMinimapChange: setShowMinimap,
    pending,
  };
}
