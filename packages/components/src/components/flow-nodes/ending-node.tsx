import { type NodeProps } from "@xyflow/react";
import { BaseNode } from "./base-node";
import { useNodeActions } from "./node-action-context";

export function EndingNode({ id, data, selected }: NodeProps) {
  const { onSettingsClick, onLinkStageClick, onClose } = useNodeActions();

  return (
    <BaseNode
      selected={selected}
      showSourceHandle={false}
      showTargetHandle
      className="border-r-4 border-r-red-500"
      title={data.label as string}
      subtitle={(data.subtitle as string) ?? (data.type as string) ?? "ending"}
      onSettingsClick={onSettingsClick ? () => onSettingsClick(id) : undefined}
      onLinkStageClick={onLinkStageClick ? () => onLinkStageClick(id) : undefined}
      onClose={onClose ? () => onClose(id) : undefined}
    />
  );
}
