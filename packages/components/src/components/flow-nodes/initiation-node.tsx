import { forwardRef } from "react";
import { type NodeProps } from "@xyflow/react";
import { BaseNode } from "./base-node";
import { useNodeActions } from "./node-action-context";

export const InitiationNode = forwardRef<HTMLDivElement, NodeProps>(
  ({ id, data, selected }, ref) => {
    const actions = useNodeActions();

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

InitiationNode.displayName = "InitiationNode";
