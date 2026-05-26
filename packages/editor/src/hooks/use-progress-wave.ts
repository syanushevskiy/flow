import { useMemo } from "react";
import { useSnapshot } from "valtio";
import { deriveProgressWave, type ProgressWave } from "com.db.tws.xsight.flow.core";
import { flowState } from "../stores/flow.store";

/**
 * Computes the canvas-wide {@link ProgressWave} from the current
 * `flowState.nodes` / `flowState.edges` and memoises it. Re-runs only
 * when those references change — which already happens once per
 * layout cycle, so the derivation cost piggybacks on existing work.
 *
 * Returned shape is identical to what `ProgressWaveContext` carries;
 * the canvas plumbs it straight through the provider.
 */
export function useProgressWave(): ProgressWave {
  const snap = useSnapshot(flowState);
  return useMemo(() => deriveProgressWave(snap.nodes, snap.edges), [snap.nodes, snap.edges]);
}
