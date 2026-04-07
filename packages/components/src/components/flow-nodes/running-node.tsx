import { type NodeProps } from "@xyflow/react";
import { BaseNode } from "./base-node";
import { useNodeActions } from "./node-action-context";

const glowStyles = `
@keyframes nodeGlow {
  0%, 100% { box-shadow: 0 0 4px 1px rgba(59, 130, 246, 0.5); }
  50% { box-shadow: 0 0 12px 4px rgba(59, 130, 246, 0.7); }
}
.flow-running-node {
  animation: nodeGlow 2s ease-in-out infinite;
}`;

let stylesInjected = false;

function injectStyles() {
  if (stylesInjected) return;
  if (typeof document === "undefined") return;

  const style = document.createElement("style");
  style.textContent = glowStyles;
  document.head.appendChild(style);
  stylesInjected = true;
}

export function RunningNode({ id, data, selected }: NodeProps) {
  injectStyles();

  const { onSettingsClick, onLinkStageClick, onClose } = useNodeActions();

  return (
    <BaseNode
      selected={selected}
      showSourceHandle
      showTargetHandle
      className="flow-running-node border-blue-500 border-2"
      title={data.label as string}
      subtitle={(data.subtitle as string) ?? (data.type as string) ?? "running"}
      onSettingsClick={onSettingsClick ? () => onSettingsClick(id) : undefined}
      onLinkStageClick={onLinkStageClick ? () => onLinkStageClick(id) : undefined}
      onClose={onClose ? () => onClose(id) : undefined}
    />
  );
}
