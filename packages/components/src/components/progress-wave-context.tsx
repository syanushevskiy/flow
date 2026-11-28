import { createContext, useContext, type ReactNode } from "react";
import { EMPTY_PROGRESS_WAVE, type ProgressWave } from "com.db.tws.xsight.flow.core";

/**
 * Derived progress-wave state for every ring and edge on the canvas:
 * when the wave is on each of them (`nodeWave` / `edgeWave`), and
 * whether there are too many running nodes to animate at all
 * (`saturated`). The whole value comes out of one pure derivation
 * (`deriveProgressWave`); hosts never author wave timing on node or
 * edge data.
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
