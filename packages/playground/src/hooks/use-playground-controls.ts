import { useState } from "react";
import { useFlow } from "com.db.tws.xsight.flow.client";
import { allExamples } from "com.db.tws.xsight.flow.data-examples";
import type { FlowData } from "com.db.tws.xsight.flow.api";

export function usePlaygroundControls() {
  const { sendFlowData, lastEvent, isReady } = useFlow();
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [lastSent, setLastSent] = useState<FlowData | null>(null);

  const handleSend = () => {
    const example = allExamples[selectedIndex];
    sendFlowData(example.data, example.config);
    setLastSent(example.data);
  };

  return {
    isReady,
    lastEvent,
    selectedIndex,
    setSelectedIndex,
    lastSent,
    handleSend,
    allExamples,
    selectedDescription: allExamples[selectedIndex].description,
  };
}
