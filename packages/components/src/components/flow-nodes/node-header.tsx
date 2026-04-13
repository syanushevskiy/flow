import { forwardRef, type ReactNode } from "react";
import { cn } from "../../lib/cn";

/** Props for the node title/subtitle header with optional inline editing. */
export interface NodeHeaderProps {
  /** Primary label displayed in the header. */
  title: string;
  /** Secondary label displayed below the title. */
  subtitle?: string;
  /** Optional icon rendered to the left of the title. */
  icon?: ReactNode;
  /** Additional CSS classes merged onto the root element. */
  className?: string;
  /** When `true`, the title renders as an editable input. */
  isEditingTitle?: boolean;
  /** When `true`, the subtitle renders as an editable input. */
  isEditingSubtitle?: boolean;
  /** Called when the title is double-clicked (typically to enter edit mode). */
  onTitleDoubleClick?: () => void;
  /** Called when the subtitle is double-clicked. */
  onSubtitleDoubleClick?: () => void;
  /** Called with the new value when a title edit is committed. */
  onTitleChange?: (value: string) => void;
  /** Called with the new value when a subtitle edit is committed. */
  onSubtitleChange?: (value: string) => void;
  /** Called when an edit field loses focus or the user presses Escape. */
  onEditBlur?: () => void;
}

/** Centered title/subtitle header with optional inline editing support. */
export const NodeHeader = forwardRef<HTMLDivElement, NodeHeaderProps>(
  (
    {
      title,
      subtitle,
      icon,
      className,
      isEditingTitle,
      isEditingSubtitle,
      onTitleDoubleClick,
      onSubtitleDoubleClick,
      onTitleChange,
      onSubtitleChange,
      onEditBlur,
    },
    ref,
  ) => {
    return (
      <div
        ref={ref}
        className={cn(
          "flex flex-col items-center justify-center px-3 pt-4 pb-2 min-h-[60px]",
          className,
        )}
      >
        <div className="flex items-center gap-1.5">
          {icon}
          {isEditingTitle ? (
            <input
              className="nodrag text-sm font-bold text-center w-full bg-transparent border-b border-primary outline-none"
              defaultValue={title}
              autoFocus
              aria-label="Edit title"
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
        </div>
        {isEditingSubtitle ? (
          <input
            className="nodrag text-xs text-center w-full bg-transparent border-b border-primary outline-none mt-0.5"
            defaultValue={subtitle}
            autoFocus
            aria-label="Edit subtitle"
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
    );
  },
);

NodeHeader.displayName = "NodeHeader";
