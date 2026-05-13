import { proxy } from "valtio";
import type { RingType } from "com.db.tws.xsight.flow.api";

export interface UiPrefsState {
  darkMode: boolean;
  ringType: RingType | null;
  expandedPanels: string[];
  /** When true, every BaseNode renders its NodeAppendix slot. Default false. */
  showAppendix: boolean;
}

export const uiPrefsState = proxy<UiPrefsState>({
  darkMode: false,
  ringType: null,
  expandedPanels: ["properties"],
  showAppendix: false,
});

export function setShowAppendix(showAppendix: boolean) {
  uiPrefsState.showAppendix = showAppendix;
}

export function toggleShowAppendix() {
  uiPrefsState.showAppendix = !uiPrefsState.showAppendix;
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
}
