import { useCallback, useEffect, useRef, useState } from "react";
import { useFlow } from "com.db.tws.xsight.flow.client";
import {
  allExamples,
  examplesById,
  exampleSlug,
  type FlowDataExample,
} from "com.db.tws.xsight.flow.data-examples";
import type { FlowData } from "com.db.tws.xsight.flow.api";

/**
 * Artificial latency added to NODE_OPEN_CLICK / FLOW_BACK round trips
 * so the playground feels like a real host that takes time to fetch
 * the next flow. Pairs with the editor's iris transition (which covers
 * the canvas while this timer runs) — the iris is the visual cue, the
 * delay is what gives it time to read.
 */
const SUBFLOW_SIMULATED_LATENCY_MS = 2000;

export function usePlaygroundControls() {
  const { sendFlowDocument, lastEvent, isReady } = useFlow();
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [lastSent, setLastSent] = useState<FlowData | null>(null);
  /**
   * The example currently displayed by the editor — the source of the
   * `parent` reference attached when a subflow is opened. Initialised
   * to `null`; set when the user clicks Send (root load) and again on
   * each `NODE_OPEN_CLICK` / `FLOW_BACK` round trip.
   */
  const [currentExample, setCurrentExample] = useState<FlowDataExample | null>(null);
  /**
   * `true` between the moment we postMessage a FLOW_DATA to the iframe
   * and the moment the iframe acknowledges with `FLOW_DATA_LOADED`.
   * Hosts use this to show a "loading flow…" indicator covering the
   * network round trip + the iframe's apply-and-relayout work.
   */
  const [isLoadingFlow, setIsLoadingFlow] = useState(false);
  /**
   * Mirror of `currentExample` read by the lastEvent effect — kept in a
   * ref so changing the current example after a Send (or a subflow open)
   * does NOT re-fire the effect with the stale event but a new
   * `currentExample` (which would otherwise produce the wrong parent).
   */
  const currentExampleRef = useRef<FlowDataExample | null>(null);
  useEffect(() => {
    currentExampleRef.current = currentExample;
  }, [currentExample]);

  /**
   * Records the last `FlowEvent` we already responded to, so the effect
   * is idempotent across effect re-runs caused by unrelated dep churn.
   */
  const lastProcessedRef = useRef<unknown>(null);

  const sendExample = useCallback(
    (example: FlowDataExample, parentExample: FlowDataExample | null) => {
      setIsLoadingFlow(true);
      // Full-document send: examples with execution timelines carry a
      // `revision` the editor's revision gate checks standalone
      // EXECUTION_STATE frames against (see use-execution-replayer).
      sendFlowDocument({
        data: example.data,
        config: example.config,
        parent: parentExample
          ? { name: parentExample.name, flowId: exampleSlug(parentExample.name) }
          : undefined,
        revision: example.revision,
      });
      setLastSent(example.data);
      setCurrentExample(example);
    },
    [sendFlowDocument],
  );

  const handleSend = useCallback(() => {
    // Picking from the dropdown is always a root-flow load — no parent.
    sendExample(allExamples[selectedIndex], null);
  }, [selectedIndex, sendExample]);

  // Subflow round trip:
  //  - NODE_OPEN_CLICK → look up the example whose slug matches
  //    `subflowId`; re-send it with `parent` pointing at the current one.
  //  - FLOW_BACK → look up the example whose slug matches `flowId`;
  //    re-send it without a parent (we're back at the root or a
  //    further-up ancestor — the host doesn't track deeper history yet).
  //
  // Both transitions are deferred by `SUBFLOW_SIMULATED_LATENCY_MS` so
  // the playground behaves like a host that has to fetch the flow
  // from a server — gives the editor's iris animation room to play.
  // The `isLoadingFlow` flag is flipped on the leading edge so the
  // "Loading flow…" indicator covers the whole wait, not just the
  // post-postMessage tail.
  useEffect(() => {
    if (!lastEvent || lastEvent === lastProcessedRef.current) return;
    lastProcessedRef.current = lastEvent;
    if (lastEvent.type === "NODE_OPEN_CLICK") {
      // FlowEvent is a distributive union — the type check narrowed payload.
      const { subflowId } = lastEvent.payload;
      const target = examplesById[subflowId];
      if (!target) return;
      setIsLoadingFlow(true);
      const parentExample = currentExampleRef.current;
      window.setTimeout(() => sendExample(target, parentExample), SUBFLOW_SIMULATED_LATENCY_MS);
    } else if (lastEvent.type === "FLOW_BACK") {
      const { flowId } = lastEvent.payload;
      const target = examplesById[flowId];
      if (!target) return;
      setIsLoadingFlow(true);
      window.setTimeout(() => sendExample(target, null), SUBFLOW_SIMULATED_LATENCY_MS);
    } else if (lastEvent.type === "FLOW_DATA_LOADED") {
      // Iframe acknowledged that the document has been applied — hide
      // the loading indicator.
      setIsLoadingFlow(false);
    }
  }, [lastEvent, sendExample]);

  return {
    isReady,
    lastEvent,
    selectedIndex,
    setSelectedIndex,
    lastSent,
    isLoadingFlow,
    handleSend,
    allExamples,
    selectedDescription: allExamples[selectedIndex].description,
    /** The example currently loaded in the editor (null before first Send). */
    currentExample,
  };
}
