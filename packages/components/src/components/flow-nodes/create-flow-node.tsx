import { forwardRef, memo } from "react";
import { type NodeProps } from "@xyflow/react";
import type { FlowMode, FlowNodeAction } from "com.db.tws.xsight.flow.api";
import { BaseNode, type BaseNodeProps } from "./base-node";
import { type RingStatus } from "./status-ring";
import type { ReactNode } from "react";

/** Type-safe accessor for untyped React Flow node `data` bag. */
function field<T>(data: Record<string, unknown>, key: string): T | undefined {
  return data[key] as T | undefined;
}

/** Configuration for creating a pre-configured flow node component via {@link createFlowNode}. */
export interface FlowNodeConfig {
  /** React `displayName` assigned to the returned component. */
  displayName: string;
  /**
   * Fixed ring status applied to every instance of this node type.
   * The derivation never touches it — `deriveProgressWave` only times
   * the progress wave on rings that are already there. Regular /
   * initiation / ending nodes stay un-ringed even when they sit on a
   * running path; the wave passes under them along the edges either
   * side.
   */
  ringStatus?: RingStatus;
  /** Additional CSS classes forwarded to {@link BaseNode}. */
  className?: string;
  /** Show the right-side source handle (default `true`). */
  showSourceHandle?: boolean;
  /** Show the left-side target handle (default `true`). */
  showTargetHandle?: boolean;
  /** Fallback subtitle used when `data.subTitle` and `data.type` are both absent. */
  defaultSubtitle: string;
  /** Optional icon rendered to the left of the title in the node header. */
  icon?: ReactNode;
  /** Visual variant controlling the node's border accent. */
  variant?: BaseNodeProps["variant"];
  /** Default operating mode for action buttons. */
  mode?: FlowMode;
}

/**
 * Factory that returns a React Flow–compatible node component
 * pre-configured with the given {@link FlowNodeConfig}.
 *
 * The component knows nothing about the progress wave: its
 * `StatusRing` finds its own place on the wave path by node id, so a
 * change to the wave re-renders rings, not nodes. Derivation **never**
 * overrides node status — regulars stay regular; only a node type
 * created with a `ringStatus`, or a node the execution overlay marks,
 * renders a ring.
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
    ringStatus: baselineRingStatus,
    className,
    showSourceHandle,
    showTargetHandle,
    defaultSubtitle,
    icon,
    variant,
    mode: configMode,
  } = config;

  // Memoised: React Flow passes stable `id`/`data`/`selected` per node, so
  // an unrelated node's change (or a viewport tick) no longer re-renders
  // this node — provided the consumed contexts are stable (see flow-canvas).
  const Component = memo(
    forwardRef<HTMLDivElement, NodeProps>(({ id, data, selected }, ref) => {
      return (
        <BaseNode
          ref={ref}
          nodeId={id}
          selected={selected}
          title={field<string>(data, "title") ?? ""}
          subtitle={
            field<string>(data, "subTitle") ?? field<string>(data, "type") ?? defaultSubtitle
          }
          statusLabel={field<string>(data, "statusLabel")}
          ringStatus={baselineRingStatus}
          className={className}
          icon={icon}
          showSourceHandle={showSourceHandle}
          showTargetHandle={showTargetHandle}
          variant={variant}
          mode={configMode}
          customActions={field<FlowNodeAction[]>(data, "actions")}
          data={data}
        />
      );
    }),
  );

  Component.displayName = displayName;

  return Component;
}
