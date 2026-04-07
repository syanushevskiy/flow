import { forwardRef } from "react";
import { type NodeProps } from "@xyflow/react";
import { BaseNode } from "./base-node";
import { type RingStatus, type RingWaveData } from "./status-ring";

interface FlowNodeConfig {
  displayName: string;
  ringStatus?: RingStatus;
  hasRingWave?: boolean;
  className?: string;
  showSourceHandle?: boolean;
  showTargetHandle?: boolean;
  defaultSubtitle: string;
}

export function createFlowNode(config: FlowNodeConfig) {
  const {
    displayName,
    ringStatus,
    hasRingWave,
    className,
    showSourceHandle,
    showTargetHandle,
    defaultSubtitle,
  } = config;

  const Component = forwardRef<HTMLDivElement, NodeProps>(({ id, data, selected }, ref) => {
    const ringWave: RingWaveData | undefined =
      hasRingWave && typeof data.ringWaveOffset === "number"
        ? {
            offset: data.ringWaveOffset as number,
            segment: data.ringWaveSegment as number,
            cycle: data.ringWaveCycle as number,
            tailCount: data.ringWaveTailCount as number | undefined,
          }
        : undefined;

    return (
      <BaseNode
        ref={ref}
        nodeId={id}
        selected={selected}
        title={data.label as string}
        subtitle={(data.subtitle as string) ?? (data.type as string) ?? defaultSubtitle}
        ringStatus={ringStatus}
        ringWave={ringWave}
        className={className}
        showSourceHandle={showSourceHandle}
        showTargetHandle={showTargetHandle}
      />
    );
  });

  Component.displayName = displayName;

  return Component;
}
