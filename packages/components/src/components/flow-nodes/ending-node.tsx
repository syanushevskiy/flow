import { forwardRef } from "react";
import { type NodeProps } from "@xyflow/react";
import { BaseNode } from "./base-node";
import { useNodeActions } from "./node-action-context";

export const EndingNode = forwardRef<HTMLDivElement, NodeProps>(
  ({ id, data, selected }, ref) => {
    const { onSettingsClick, onLinkStageClick, onClose } = useNodeActions();

    return (
      <BaseNode
        ref={ref}
        selected={selected}
        showSourceHandle={false}
        showTargetHandle
        className="border-r-4 border-r-node-ending"
        title={data.label as string}
        subtitle={
          (data.subtitle as string) ?? (data.type as string) ?? "ending"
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

EndingNode.displayName = "EndingNode";
