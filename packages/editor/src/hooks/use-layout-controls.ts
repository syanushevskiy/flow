import { useCallback, useEffect, useRef, useState } from "react";
import { useSnapshot } from "valtio";
import { useReactFlow } from "@xyflow/react";
import {
  applyElkLayout,
  MIN_NODE_SPACING,
  type LayoutDirection,
} from "com.db.tws.xsight.flow.core";
import { flowState, setNodePositions, capturePristine } from "../stores/flow.store";

const FIT_VIEW_DURATION_MS = 400;

/**
 * Holds the current layout direction (default `"horizontal"`) and node
 * spacing (default = minimum), runs ELK whenever either changes or the
 * node set is first loaded, writes the resulting positions back to the
 * flow store, and fits the viewport so the user always sees the whole
 * graph after a direction toggle.
 */
export function useLayoutControls() {
  const snap = useSnapshot(flowState);
  const { fitView } = useReactFlow();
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
    async (next: LayoutDirection) => {
      setDirection(next);
      await runLayout(next, nodeSpacing);
      // `setNodePositions` mutates valtio synchronously, but React Flow's
      // internal store doesn't see the new positions until the controlled
      // `nodes` prop flows in on the next render. Calling `fitView` inline
      // would read stale bounds; defer one paint so React Flow has applied
      // and measured the new geometry first.
      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          fitView({ duration: FIT_VIEW_DURATION_MS, padding: 0.2 });
        });
      });
    },
    [runLayout, nodeSpacing, fitView],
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
