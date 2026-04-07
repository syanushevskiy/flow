import { forwardRef } from "react";
import { type NodeProps } from "@xyflow/react";
import { BaseNode, type RingWaveData } from "./base-node";
import { useNodeActions } from "./node-action-context";

export const RunningNode = forwardRef<HTMLDivElement, NodeProps>(
  ({ id, data, selected }, ref) => {
    const actions = useNodeActions();

    const ringWave: RingWaveData | undefined =
      typeof data.ringWaveOffset === "number"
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
        selected={selected}
        showSourceHandle
        showTargetHandle
        className=""
        ringStatus="running"
        ringWave={ringWave}
        title={data.label as string}
        subtitle={
          (data.subtitle as string) ?? (data.type as string) ?? "running"
        }
        onSettingsClick={
          actions.onSettingsClick ? () => actions.onSettingsClick!(id) : undefined
        }
        onLinkStageClick={
          actions.onLinkStageClick
            ? () => actions.onLinkStageClick!(id)
            : undefined
        }
        onClose={actions.onClose ? () => actions.onClose!(id) : undefined}
        isEditingTitle={
          actions.editingNodeId === id && actions.editingField === "title"
        }
        isEditingSubtitle={
          actions.editingNodeId === id && actions.editingField === "subtitle"
        }
        onTitleDoubleClick={
          actions.isEditMode
            ? () => actions.onTitleDoubleClick?.(id)
            : undefined
        }
        onSubtitleDoubleClick={
          actions.isEditMode
            ? () => actions.onSubtitleDoubleClick?.(id)
            : undefined
        }
        onTitleChange={
          actions.onTitleChange
            ? (v) => actions.onTitleChange!(id, v)
            : undefined
        }
        onSubtitleChange={
          actions.onSubtitleChange
            ? (v) => actions.onSubtitleChange!(id, v)
            : undefined
        }
        onEditBlur={actions.onEditBlur}
      />
    );
  },
);

RunningNode.displayName = "RunningNode";
