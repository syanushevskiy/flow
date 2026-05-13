import { useCallback } from "react";
import { useSnapshot } from "valtio";
import { toggleShowAppendix, uiPrefsState } from "../stores/ui-prefs.store";

/** Bridges the ui-prefs store to the toolbar Appendix toggle. */
export function useAppendixToggle() {
  const snap = useSnapshot(uiPrefsState);
  const onToggle = useCallback(() => toggleShowAppendix(), []);
  return { enabled: snap.showAppendix, onToggle };
}
