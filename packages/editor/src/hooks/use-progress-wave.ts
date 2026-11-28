import { useMemo, useRef } from "react";
import { useSnapshot } from "valtio";
import {
  deriveProgressWave,
  isSameProgressWave,
  type ProgressWave,
} from "com.db.tws.xsight.flow.core";
import { executionState } from "../stores/execution.store";
import { flowState } from "../stores/flow.store";
import { layoutState } from "../stores/layout.store";
import { buildProgressWaveInput } from "../stores/progress-wave-input";
import { uiPrefsState } from "../stores/ui-prefs.store";

/**
 * Computes the canvas-wide {@link ProgressWave} from the loaded flow, the
 * live execution overlay and the committed layout.
 *
 * The returned object keeps its identity for as long as the wave itself
 * is unchanged. The stores hand out fresh snapshots on every selection
 * click, drag tick and measurement, and the wave is context for *every*
 * node and edge — re-deriving is cheap, but handing out a new identical
 * object would re-render the whole canvas and restart each animation.
 */
export function useProgressWave(): ProgressWave {
  const flow = useSnapshot(flowState);
  const execution = useSnapshot(executionState);
  const { direction } = useSnapshot(layoutState);
  const { ringType } = useSnapshot(uiPrefsState);

  const derived = useMemo(() => {
    const { nodes, edges, lengths } = buildProgressWaveInput({
      nodes: flow.nodes,
      edges: flow.edges,
      execution: execution.nodes,
      traversedEdgeIds: execution.focus?.traversedEdgeIds ?? null,
      direction,
      globalRingType: ringType,
    });
    return deriveProgressWave(nodes, edges, { lengths });
  }, [flow.nodes, flow.edges, execution.nodes, execution.focus, direction, ringType]);

  // Keep-the-previous-object, done during render on purpose: the value is
  // needed by this very render. It is safe to repeat or discard — the ref
  // only ever swaps one wave for a structurally different one, so a render
  // React throws away cannot leave a wrong wave behind.
  const current = useRef(derived);
  if (!isSameProgressWave(current.current, derived)) current.current = derived;
  return current.current;
}
