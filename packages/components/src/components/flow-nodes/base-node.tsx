import { forwardRef, type ReactNode } from "react";
import { Handle, Position } from "@xyflow/react";
import { Settings, Plus, X } from "lucide-react";
import { cn } from "../../lib/cn";

export interface BaseNodeProps {
  children?: ReactNode;
  className?: string;
  selected?: boolean;
  showSourceHandle?: boolean;
  showTargetHandle?: boolean;
  title?: string;
  subtitle?: string;
  onClose?: () => void;
  onSettingsClick?: () => void;
  onLinkStageClick?: () => void;
  isEditingTitle?: boolean;
  isEditingSubtitle?: boolean;
  onTitleChange?: (value: string) => void;
  onSubtitleChange?: (value: string) => void;
  onTitleDoubleClick?: () => void;
  onSubtitleDoubleClick?: () => void;
  onEditBlur?: () => void;
}

const FOLD_SIZE = 32;

export const BaseNode = forwardRef<HTMLDivElement, BaseNodeProps>(
  (
    {
      children,
      className,
      selected = false,
      showSourceHandle = true,
      showTargetHandle = true,
      title,
      subtitle,
      onClose,
      onSettingsClick,
      onLinkStageClick,
      isEditingTitle = false,
      isEditingSubtitle = false,
      onTitleChange,
      onSubtitleChange,
      onTitleDoubleClick,
      onSubtitleDoubleClick,
      onEditBlur,
    },
    ref,
  ) => {
    return (
      <div
        ref={ref}
        className={cn(
          "relative w-[240px] rounded-lg border bg-card shadow-sm text-card-foreground",
          selected && "ring-2 ring-primary",
          className,
        )}
      >
        {showTargetHandle && (
          <Handle type="target" position={Position.Left} />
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
          <Handle type="source" position={Position.Right} />
        )}
      </div>
    );
  },
);

BaseNode.displayName = "BaseNode";
