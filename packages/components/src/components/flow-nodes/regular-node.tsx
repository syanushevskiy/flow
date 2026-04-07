import { forwardRef } from "react";
import { type NodeProps } from "@xyflow/react";
import { BaseNode } from "./base-node";
import { useNodeActions } from "./node-action-context";

export const RegularNode = forwardRef<HTMLDivElement, NodeProps>(
  ({ id, data, selected }, ref) => {
    const { onSettingsClick, onLinkStageClick, onClose } = useNodeActions();

    return (
      <BaseNode
        ref={ref}
        selected={selected}
        showSourceHandle
        showTargetHandle
        title={data.label as string}
        subtitle={
          (data.subtitle as string) ?? (data.type as string) ?? "regular"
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

RegularNode.displayName = "RegularNode";
