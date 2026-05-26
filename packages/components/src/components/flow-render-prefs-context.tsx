import { createContext, useContext, type ReactNode } from "react";

/**
 * Render-time preferences that affect *how* the canvas paints, not
 * *what* it contains. Kept distinct from `NodeActionContext` (which
 * carries behaviour — click handlers, edit mode) so the two can evolve
 * independently and edges (which don't deal with node actions) can
 * still consume render prefs cheanly.
 */
export interface FlowRenderPrefs {
  /**
   * When `false`, animated comet particles are suppressed on rings and
   * progress-wave edges — the static ring stroke + edge dashes still
   * render. Default `true` mirrors the previous always-on behaviour.
   */
  cometAnimation: boolean;
}

const DEFAULT_PREFS: FlowRenderPrefs = { cometAnimation: true };

export const FlowRenderPrefsContext = createContext<FlowRenderPrefs>(DEFAULT_PREFS);

export function useFlowRenderPrefs(): FlowRenderPrefs {
  return useContext(FlowRenderPrefsContext);
}

export interface FlowRenderPrefsProviderProps {
  prefs: FlowRenderPrefs;
  children: ReactNode;
}

export function FlowRenderPrefsProvider({ prefs, children }: FlowRenderPrefsProviderProps) {
  return (
    <FlowRenderPrefsContext.Provider value={prefs}>{children}</FlowRenderPrefsContext.Provider>
  );
}
