import { proxy } from "valtio";
import { proxyMap } from "valtio/utils";
import type { RingType } from "com.db.tws.xsight.flow.api";

export interface UiPrefsState {
  darkMode: boolean;
  ringType: RingType | null;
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
  expandedPanels: ["properties"],
  showAppendix: false,
  nodeAppendixOverrides: proxyMap<string, boolean>(),
});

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
  uiPrefsState.expandedPanels = ["properties"];
  uiPrefsState.showAppendix = false;
  uiPrefsState.nodeAppendixOverrides.clear();
}
