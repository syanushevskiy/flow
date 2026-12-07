import { proxy } from "valtio";
import { proxyMap } from "valtio/utils";
import type { RingType } from "com.db.tws.xsight.flow.api";
import { WAVE_SIZE, clampWaveSize } from "com.db.tws.xsight.flow.core";

export interface UiPrefsState {
  darkMode: boolean;
  ringType: RingType | null;
  /**
   * When `true`, the progress wave runs on rings and the edges leading
   * to running nodes. When `false`, the editor does not render it at all
   * — the static ring stroke + status colour still show. Flip off on
   * large flows where animation cost dominates.
   */
  cometAnimation: boolean;
  /**
   * How big the progress wave is drawn, as a multiple of its designed
   * size. Always inside the `WAVE_SIZE` range — {@link setWaveSize} clamps.
   */
  waveSize: number;
  /**
   * Whether the canvas shows its minimap (above the navigation bar).
   * Off by default; the user's choice holds across flow loads.
   */
  showMinimap: boolean;
  expandedPanels: string[];
  /** When true, every BaseNode renders its NodeAppendix slot. Default false. */
  showAppendix: boolean;
  /**
   * Per-node visibility override. Resolution: `overrides.get(id) ?? showAppendix`.
   * A `proxyMap` so mutations propagate through {@link useSnapshot}.
   */
  nodeAppendixOverrides: Map<string, boolean>;
}

export const uiPrefsState = proxy<UiPrefsState>({
  darkMode: false,
  ringType: null,
  cometAnimation: true,
  waveSize: WAVE_SIZE.default,
  showMinimap: false,
  expandedPanels: ["properties"],
  showAppendix: false,
  nodeAppendixOverrides: proxyMap<string, boolean>(),
});

export function setShowMinimap(showMinimap: boolean) {
  uiPrefsState.showMinimap = showMinimap;
}

export function setShowAppendix(showAppendix: boolean) {
  uiPrefsState.showAppendix = showAppendix;
}

export function toggleShowAppendix() {
  uiPrefsState.showAppendix = !uiPrefsState.showAppendix;
}

/** Resolves the effective appendix visibility for a single node. */
export function isAppendixEnabledFor(nodeId: string): boolean {
  const override = uiPrefsState.nodeAppendixOverrides.get(nodeId);
  return override ?? uiPrefsState.showAppendix;
}

/**
 * Flips the per-node visibility against its currently-resolved value, so a
 * single click on a node's toggle always inverts what the user sees.
 */
export function toggleNodeAppendix(nodeId: string) {
  uiPrefsState.nodeAppendixOverrides.set(nodeId, !isAppendixEnabledFor(nodeId));
}

/** Clears the per-node override so the node falls back to the global toggle. */
export function clearNodeAppendixOverride(nodeId: string) {
  uiPrefsState.nodeAppendixOverrides.delete(nodeId);
}

export function setDarkMode(darkMode: boolean) {
  uiPrefsState.darkMode = darkMode;
}

export function setRingType(ringType: RingType | null) {
  uiPrefsState.ringType = ringType;
}

export function setCometAnimation(cometAnimation: boolean) {
  uiPrefsState.cometAnimation = cometAnimation;
}

/** Sets the progress-wave size, clamped to the supported range. */
export function setWaveSize(waveSize: number) {
  uiPrefsState.waveSize = clampWaveSize(waveSize);
}

export function togglePanel(panelId: string) {
  const idx = uiPrefsState.expandedPanels.indexOf(panelId);
  if (idx >= 0) {
    uiPrefsState.expandedPanels.splice(idx, 1);
  } else {
    uiPrefsState.expandedPanels.push(panelId);
  }
}

export function resetUiPrefs() {
  uiPrefsState.darkMode = false;
  uiPrefsState.ringType = null;
  uiPrefsState.cometAnimation = true;
  uiPrefsState.waveSize = WAVE_SIZE.default;
  uiPrefsState.showMinimap = false;
  uiPrefsState.expandedPanels = ["properties"];
  uiPrefsState.showAppendix = false;
  uiPrefsState.nodeAppendixOverrides.clear();
}
