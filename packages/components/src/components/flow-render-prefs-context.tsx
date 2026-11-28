import { createContext, useContext, type ReactNode } from "react";
import { WAVE_SIZE } from "com.db.tws.xsight.flow.core";

/**
 * Render-time preferences that affect *how* the canvas paints, not
 * *what* it contains. Kept distinct from `NodeActionContext` (which
 * carries behaviour — click handlers, edit mode) so the two can evolve
 * independently and edges (which don't deal with node actions) can
 * still consume render prefs cheaply.
 */
export interface FlowRenderPrefs {
  /**
   * The user's animation switch. When `false` nothing on the canvas
   * moves: no progress wave, no marching dashes on edges, no one-shot
   * status effects — rings and edges still render in their colours.
   * Default `true`.
   */
  cometAnimation: boolean;
  /**
   * `true` while the animations that run *all the time* — the wave and
   * the marching dashes — are held back although the switch is on,
   * because too many nodes are running to animate them cheaply. Whoever
   * provides these prefs sets it from `ProgressWave.saturated`. Kept
   * here, not read from the wave, so that an edge can learn it without
   * re-rendering every time the wave itself changes.
   */
  animationPaused?: boolean;
  /**
   * How big the progress wave is drawn, as a multiple of its designed
   * size (`1`). Optional so existing providers keep working; absent
   * means the default.
   */
  waveSize?: number;
}

const DEFAULT_PREFS: FlowRenderPrefs = { cometAnimation: true, waveSize: WAVE_SIZE.default };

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
