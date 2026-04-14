import { forwardRef, type ReactNode } from "react";
import { type NodeProps } from "@xyflow/react";
import type { FlowMode, FlowNodeAction } from "com.db.tws.xsight.flow.core";
import { BaseNode, type BaseNodeProps } from "./base-node";
import { type RingStatus, type RingWaveData } from "./status-ring";

/** Configuration for creating a pre-configured flow node component via {@link createFlowNode}. */
export interface FlowNodeConfig {
  /** React `displayName` assigned to the returned component. */
  displayName: string;
  /** Fixed ring status applied to every instance of this node type. */
  ringStatus?: RingStatus;
  /** When `true`, the node reads `ringWave*` fields from `data` to animate the status ring. */
  hasRingWave?: boolean;
  /** Additional CSS classes forwarded to {@link BaseNode}. */
  className?: string;
  /** Show the right-side source handle (default `true`). */
  showSourceHandle?: boolean;
  /** Show the left-side target handle (default `true`). */
  showTargetHandle?: boolean;
  /** Fallback subtitle used when `data.subtitle` and `data.type` are both absent. */
  defaultSubtitle: string;
  /** Optional icon rendered to the left of the title in the node header. */
  icon?: ReactNode;
  /** Visual variant controlling the node's border accent. */
  variant?: BaseNodeProps["variant"];
  /** Default operating mode for action buttons. Can be overridden per-node via `data.mode`. */
  mode?: FlowMode;
}

/**
 * Factory that returns a React Flow–compatible node component pre-configured
 * with the given {@link FlowNodeConfig}.
 *
 * @example
 * ```ts
 * export const MyNode = createFlowNode({
 *   displayName: "MyNode",
 *   variant: "initiation",
 *   showTargetHandle: false,
 *   defaultSubtitle: "start",
 * });
 * ```
 */
export function createFlowNode(config: FlowNodeConfig) {
  const {
    displayName,
    ringStatus,
    hasRingWave,
    className,
    showSourceHandle,
    showTargetHandle,
    defaultSubtitle,
    icon,
    variant,
    mode: configMode,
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
        icon={icon}
        showSourceHandle={showSourceHandle}
        showTargetHandle={showTargetHandle}
        variant={variant}
        mode={(data.mode as FlowMode) ?? configMode}
        customActions={data.actions as FlowNodeAction[] | undefined}
      />
    );
  });

  Component.displayName = displayName;

  return Component;
}
