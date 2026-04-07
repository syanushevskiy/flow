import { forwardRef } from "react";
import { type NodeProps } from "@xyflow/react";
import { BaseNode } from "./base-node";
import { useNodeActions } from "./node-action-context";

export const RunningNode = forwardRef<HTMLDivElement, NodeProps>(
  ({ id, data, selected }, ref) => {
    const { onSettingsClick, onLinkStageClick, onClose } = useNodeActions();

    return (
      <BaseNode
        ref={ref}
        selected={selected}
        showSourceHandle
        showTargetHandle
        className="flow-running-node border-2 border-node-running"
        title={data.label as string}
        subtitle={
          (data.subtitle as string) ?? (data.type as string) ?? "running"
        }
        onSettingsClick={onSettingsClick ? () => onSettingsClick(id) : undefined}
        onLinkStageClick={
          onLinkStageClick ? () => onLinkStageClick(id) : undefined
        }
        onClose={onClose ? () => onClose(id) : undefined}
      />
    );
  },
);

RunningNode.displayName = "RunningNode";
