import { proxy } from "valtio";
import type { RingType } from "com.db.tws.xsight.flow.core";

export interface UiPrefsState {
  darkMode: boolean;
  ringType: RingType | null;
  expandedPanels: string[];
}

export const uiPrefsState = proxy<UiPrefsState>({
  darkMode: false,
  ringType: null,
  expandedPanels: ["properties"],
});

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
}
