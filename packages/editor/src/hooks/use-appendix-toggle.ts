import { useCallback } from "react";
import { useSnapshot } from "valtio";
import { toggleShowAppendix, toggleNodeAppendix, uiPrefsState } from "../stores/ui-prefs.store";

/**
 * Bridges the ui-prefs store to the toolbar Appendix toggle AND the
 * per-node toggle on each BaseNode. Returns:
 *  - `enabled` / `onToggle` — global Appendix on/off (toolbar).
 *  - `enabledFor(id)` / `onToggleNode(id)` — per-node resolver and dispatcher
 *    that FlowCanvas wires into `AppendixContext.Provider` so every BaseNode
 *    can read its own state and toggle without coupling to valtio directly.
 */
export function useAppendixToggle() {
  const snap = useSnapshot(uiPrefsState);

  const onToggle = useCallback(() => toggleShowAppendix(), []);
  const onToggleNode = useCallback((nodeId: string) => toggleNodeAppendix(nodeId), []);

  // Closure references `snap` so it changes whenever the store does — keeps
  // BaseNode's `useAppendix()` re-rendering when a toggle flips elsewhere.
  const enabledFor = useCallback(
    (nodeId: string) => snap.nodeAppendixOverrides.get(nodeId) ?? snap.showAppendix,
    [snap],
  );

  return { enabled: snap.showAppendix, onToggle, enabledFor, onToggleNode };
}
