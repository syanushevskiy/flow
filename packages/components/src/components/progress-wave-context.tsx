import { createContext, useContext, type ReactNode } from "react";
import { EMPTY_PROGRESS_WAVE, type ProgressWave } from "com.db.tws.xsight.flow.core";

/**
 * Derived progress-wave state propagated to every node and edge in the
 * canvas: which nodes are on the running path (`effectiveStatus`) and
 * what timing each ring/edge gets if the comet is animating
 * (`nodeWave` / `edgeWave`). The whole value comes out of one pure
 * derivation (`deriveProgressWave`); components never look at
 * `data.ringWave*` / `data.wave*` directly anymore.
 *
 * Default is the frozen `EMPTY_PROGRESS_WAVE` so components rendered
 * outside the provider (tests, storybook, stand-alone uses) still
 * have a stable, type-safe value to consume.
 */
export const ProgressWaveContext = createContext<ProgressWave>(EMPTY_PROGRESS_WAVE);

export function useProgressWaveContext(): ProgressWave {
  return useContext(ProgressWaveContext);
}

export interface ProgressWaveProviderProps {
  value: ProgressWave;
  children: ReactNode;
}

export function ProgressWaveProvider({ value, children }: ProgressWaveProviderProps) {
  return <ProgressWaveContext.Provider value={value}>{children}</ProgressWaveContext.Provider>;
}
