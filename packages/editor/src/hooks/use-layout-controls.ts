import { useCallback, useEffect, useRef, useState } from "react";
import { useSnapshot } from "valtio";
import {
  applyElkLayout,
  MIN_NODE_SPACING,
  type LayoutDirection,
} from "com.db.tws.xsight.flow.core";
import { flowState, setNodePositions, capturePristine } from "../stores/flow.store";

/**
 * Holds the current layout direction (default `"horizontal"`) and node
 * spacing (default = minimum), runs ELK whenever either changes or the
 * node set is first loaded, and writes the resulting positions back to
 * the flow store.
 */
export function useLayoutControls() {
  const snap = useSnapshot(flowState);
  const [direction, setDirection] = useState<LayoutDirection>("horizontal");
  const [nodeSpacing, setNodeSpacing] = useState<number>(MIN_NODE_SPACING);
  const [pending, setPending] = useState(false);
  const initialAppliedRef = useRef(false);

  const runLayout = useCallback(async (nextDirection: LayoutDirection, nextSpacing: number) => {
    if (flowState.nodes.length === 0) return;
    setPending(true);
    try {
      const positioned = await applyElkLayout(flowState.nodes, flowState.edges, nextDirection, {
        nodeSpacing: nextSpacing,
      });
      setNodePositions(positioned);
    } finally {
      setPending(false);
    }
  }, []);

  const onDirectionChange = useCallback(
    (next: LayoutDirection) => {
      setDirection(next);
      void runLayout(next, nodeSpacing);
    },
    [runLayout, nodeSpacing],
  );

  const onNodeSpacingChange = useCallback(
    (next: number) => {
      setNodeSpacing(next);
      void runLayout(direction, next);
    },
    [runLayout, direction],
  );

  useEffect(() => {
    if (initialAppliedRef.current || snap.nodes.length === 0) return;
    initialAppliedRef.current = true;
    // After the first auto-layout completes, refresh the pristine snapshot
    // so the post-layout positions are the official starting state — otherwise
    // Discard Changes would consider the canvas dirty from the moment it loads.
    void runLayout(direction, nodeSpacing).then(() => capturePristine());
  }, [snap.nodes.length, direction, nodeSpacing, runLayout]);

  return { direction, onDirectionChange, nodeSpacing, onNodeSpacingChange, pending };
}
