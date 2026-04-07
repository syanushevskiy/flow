import { type NodeProps } from "@xyflow/react";
import { BaseNode } from "./base-node";
import { useNodeActions } from "./node-action-context";

export function InitiationNode({ id, data, selected }: NodeProps) {
  const { onSettingsClick, onLinkStageClick, onClose } = useNodeActions();

  return (
    <BaseNode
      selected={selected}
      showSourceHandle
      showTargetHandle={false}
      className="border-l-4 border-l-emerald-500"
      title={data.label as string}
      subtitle={(data.subtitle as string) ?? (data.type as string) ?? "initiation"}
      onSettingsClick={onSettingsClick ? () => onSettingsClick(id) : undefined}
      onLinkStageClick={onLinkStageClick ? () => onLinkStageClick(id) : undefined}
      onClose={onClose ? () => onClose(id) : undefined}
    />
  );
}
