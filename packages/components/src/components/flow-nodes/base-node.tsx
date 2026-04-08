import { forwardRef, useEffect, useRef, useState, type ReactNode } from "react";
import { Handle, Position } from "@xyflow/react";
import { Settings, Plus, X } from "lucide-react";
import { cn } from "../../lib/cn";
import {
  RING_GAP,
  StatusRing,
  STATUS_TAGS,
  type RingStatus,
  type RingWaveData,
} from "./status-ring";
import { useNodeActions } from "./node-action-context";

export type { RingStatus, RingWaveData } from "./status-ring";

export interface BaseNodeProps {
  nodeId: string;
  children?: ReactNode;
  className?: string;
  selected?: boolean;
  showSourceHandle?: boolean;
  showTargetHandle?: boolean;
  ringStatus?: RingStatus;
  ringWave?: RingWaveData;
  title?: string;
  subtitle?: string;
}

const FOLD_SIZE = 32;

export const BaseNode = forwardRef<HTMLDivElement, BaseNodeProps>(
  (
    {
      nodeId,
      children,
      className,
      selected = false,
      showSourceHandle = true,
      showTargetHandle = true,
      ringStatus,
      ringWave,
      title,
      subtitle,
    },
    ref,
  ) => {
    const actions = useNodeActions();
    const innerRef = useRef<HTMLDivElement>(null);
    const [nodeHeight, setNodeHeight] = useState(100);

    useEffect(() => {
      const el = innerRef.current;
      if (!el || !ringStatus) return;
      const obs = new ResizeObserver(([entry]) => {
        setNodeHeight(entry.contentRect.height);
      });
      obs.observe(el);
      return () => obs.disconnect();
    }, [ringStatus]);

    // Merge refs
    const setRefs = (node: HTMLDivElement | null) => {
      (innerRef as React.MutableRefObject<HTMLDivElement | null>).current = node;
      if (typeof ref === "function") ref(node);
      else if (ref) (ref as React.MutableRefObject<HTMLDivElement | null>).current = node;
    };

    const handleOffset = ringStatus ? RING_GAP : 0;

    // Derive action bindings from context
    const onClose = actions.onClose ? () => actions.onClose!(nodeId) : undefined;
    const onSettingsClick = actions.onSettingsClick
      ? () => actions.onSettingsClick!(nodeId)
      : undefined;
    const onLinkStageClick = actions.onLinkStageClick
      ? () => actions.onLinkStageClick!(nodeId)
      : undefined;
    const isEditingTitle = actions.editingNodeId === nodeId && actions.editingField === "title";
    const isEditingSubtitle =
      actions.editingNodeId === nodeId && actions.editingField === "subtitle";
    const onTitleDoubleClick = actions.isEditMode
      ? () => actions.onTitleDoubleClick?.(nodeId)
      : undefined;
    const onSubtitleDoubleClick = actions.isEditMode
      ? () => actions.onSubtitleDoubleClick?.(nodeId)
      : undefined;
    const onTitleChange = actions.onTitleChange
      ? (v: string) => actions.onTitleChange!(nodeId, v)
      : undefined;
    const onSubtitleChange = actions.onSubtitleChange
      ? (v: string) => actions.onSubtitleChange!(nodeId, v)
      : undefined;
    const onEditBlur = actions.onEditBlur;

    return (
      <div
        ref={setRefs}
        className={cn(
          "relative w-[240px] rounded-lg border bg-card shadow-sm text-card-foreground",
          selected && "ring-2 ring-primary",
          className,
        )}
        style={ringStatus ? { overflow: "visible" } : undefined}
      >
        {ringStatus && <StatusRing status={ringStatus} height={nodeHeight} ringWave={ringWave} />}

        {showTargetHandle && (
          <Handle
            type="target"
            position={Position.Left}
            style={handleOffset ? { left: -handleOffset } : undefined}
          />
        )}

        {/* Folded corner triangle */}
        <svg
          className="absolute top-0 right-0 pointer-events-none"
          width={FOLD_SIZE}
          height={FOLD_SIZE}
          viewBox={`0 0 ${FOLD_SIZE} ${FOLD_SIZE}`}
        >
          <path
            d={`M0 0 L${FOLD_SIZE} ${FOLD_SIZE} L${FOLD_SIZE} 0 Z`}
            className="fill-muted stroke-border"
            strokeWidth="1"
          />
        </svg>
        {/* Close button inside the folded triangle area */}
        <button
          type="button"
          onClick={onClose}
          className="absolute top-0.5 right-0.5 flex h-4 w-4 items-center justify-center text-muted-foreground hover:text-foreground transition-colors"
          aria-label="Close node"
        >
          <X className="h-2.5 w-2.5" />
        </button>

        {/* Centered title and subtitle */}
        {title && (
          <div className="flex flex-col items-center justify-center px-3 pt-4 pb-2 min-h-[60px]">
            {isEditingTitle ? (
              <input
                className="text-sm font-bold text-center w-full bg-transparent border-b border-primary outline-none"
                defaultValue={title}
                autoFocus
                onMouseDown={(e) => e.stopPropagation()}
                onClick={(e) => e.stopPropagation()}
                onBlur={(e) => {
                  onTitleChange?.(e.target.value);
                  onEditBlur?.();
                }}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    onTitleChange?.((e.target as HTMLInputElement).value);
                    onEditBlur?.();
                  }
                  if (e.key === "Escape") onEditBlur?.();
                }}
              />
            ) : (
              <span
                className="text-sm font-bold leading-tight text-center"
                onDoubleClick={onTitleDoubleClick}
              >
                {title}
              </span>
            )}
            {isEditingSubtitle ? (
              <input
                className="text-xs text-center w-full bg-transparent border-b border-primary outline-none mt-0.5"
                defaultValue={subtitle}
                autoFocus
                onMouseDown={(e) => e.stopPropagation()}
                onClick={(e) => e.stopPropagation()}
                onBlur={(e) => {
                  onSubtitleChange?.(e.target.value);
                  onEditBlur?.();
                }}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    onSubtitleChange?.((e.target as HTMLInputElement).value);
                    onEditBlur?.();
                  }
                  if (e.key === "Escape") onEditBlur?.();
                }}
              />
            ) : (
              subtitle && (
                <span
                  className="text-xs text-muted-foreground text-center mt-0.5"
                  onDoubleClick={onSubtitleDoubleClick}
                >
                  {subtitle}
                </span>
              )
            )}
          </div>
        )}

        {/* Content slot */}
        {children && <div className="px-3 py-2">{children}</div>}

        {/* Status tag */}
        {ringStatus && (
          <div className="flex justify-end px-3 -mt-1">
            <span
              className={cn(
                "inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ring-1 ring-inset",
                STATUS_TAGS[ringStatus].tagClass,
              )}
            >
              {STATUS_TAGS[ringStatus].label}
            </span>
          </div>
        )}

        {/* Action buttons */}
        <div className="flex items-center justify-between border-t px-3 py-2">
          <button
            type="button"
            onClick={onSettingsClick}
            className="flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground transition-colors"
            aria-label="Settings"
          >
            <Settings className="h-3 w-3" />
            Settings
          </button>
          <button
            type="button"
            onClick={onLinkStageClick}
            className="flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground transition-colors"
            aria-label="Link stage"
          >
            <Plus className="h-3 w-3" />
            Link stage
          </button>
        </div>

        {showSourceHandle && (
          <Handle
            type="source"
            position={Position.Right}
            style={handleOffset ? { right: -handleOffset } : undefined}
          />
        )}
      </div>
    );
  },
);

BaseNode.displayName = "BaseNode";
