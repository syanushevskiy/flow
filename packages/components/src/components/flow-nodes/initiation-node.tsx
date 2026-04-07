import { forwardRef } from "react";
import { type NodeProps } from "@xyflow/react";
import { BaseNode } from "./base-node";
import { useNodeActions } from "./node-action-context";

export const InitiationNode = forwardRef<HTMLDivElement, NodeProps>(
  ({ id, data, selected }, ref) => {
    const { onSettingsClick, onLinkStageClick, onClose } = useNodeActions();

    return (
      <BaseNode
        ref={ref}
        selected={selected}
        showSourceHandle
        showTargetHandle={false}
        className="border-l-4 border-l-node-initiation"
        title={data.label as string}
        subtitle={
          (data.subtitle as string) ?? (data.type as string) ?? "initiation"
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

InitiationNode.displayName = "InitiationNode";
