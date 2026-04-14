import { forwardRef, useState, useRef, useEffect, type ComponentType } from "react";
import {
  Settings,
  Plus,
  Eye,
  Send,
  Activity,
  MoreHorizontal,
  Download,
  Trash2,
  Copy,
  Play,
  Flag,
  Pencil,
  Check,
  X,
  Upload,
  RefreshCw,
  Search,
  Zap,
  FileText,
  Link,
} from "lucide-react";
import type { FlowMode, FlowNodeAction } from "com.db.tws.xsight.flow.core";
import { cn } from "../../lib/cn";

/** Map of icon name strings to lucide-react components. */
const iconMap: Record<string, ComponentType<{ className?: string }>> = {
  settings: Settings,
  plus: Plus,
  eye: Eye,
  send: Send,
  activity: Activity,
  download: Download,
  trash: Trash2,
  copy: Copy,
  play: Play,
  flag: Flag,
  pencil: Pencil,
  check: Check,
  x: X,
  upload: Upload,
  refresh: RefreshCw,
  search: Search,
  zap: Zap,
  file: FileText,
  link: Link,
  more: MoreHorizontal,
};

/** Resolve an icon name to a lucide component, or `null` if unknown. */
function resolveIcon(name?: string) {
  if (!name) return null;
  const Icon = iconMap[name];
  return Icon ? <Icon className="h-3 w-3" /> : null;
}

/** Props for the node footer action buttons. */
export interface NodeActionsProps {
  /** Which button set to render (default `"read"`). */
  mode?: FlowMode;
  /** Called when the Settings button is clicked (edit mode). */
  onSettingsClick?: () => void;
  /** Called when the Link stage button is clicked (edit mode). */
  onLinkStageClick?: () => void;
  /** Called when the Display button is clicked (read mode). */
  onDisplayClick?: () => void;
  /** Called when the Submit button is clicked (submit mode). */
  onSubmitClick?: () => void;
  /** Called when the Monitor button is clicked (submit mode). */
  onMonitorClick?: () => void;
  /** Structured actions that replace mode-based buttons when provided. */
  customActions?: FlowNodeAction[];
  /** Called when a custom action button is clicked. */
  onActionClick?: (actionId: string) => void;
  /** Additional CSS classes merged onto the root element. */
  className?: string;
}

const btnClass =
  "flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground transition-colors";

/** Renders a single action as a button. */
function ActionButton({
  action,
  onClick,
}: {
  action: FlowNodeAction;
  onClick: (actionId: string) => void;
}) {
  const icon = resolveIcon(action.icon);
  return (
    <button
      type="button"
      onClick={() => onClick(action.actionId)}
      className={btnClass}
      aria-label={action.label}
    >
      {icon}
      {action.label}
    </button>
  );
}

/** Dropdown that shows overflow actions (from the second action onwards). */
function ActionsDropdown({
  actions,
  onClick,
}: {
  actions: FlowNodeAction[];
  onClick: (actionId: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    function handleClickOutside(e: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [open]);

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className={btnClass}
        aria-label="Actions"
        aria-expanded={open}
      >
        <MoreHorizontal className="h-3 w-3" />
        Actions
      </button>
      {open && (
        <div className="absolute bottom-full right-0 mb-1 min-w-[140px] rounded-md border bg-popover p-1 shadow-md z-50">
          {actions.map((action) => {
            const icon = resolveIcon(action.icon);
            return (
              <button
                key={action.actionId}
                type="button"
                onClick={() => {
                  onClick(action.actionId);
                  setOpen(false);
                }}
                className="flex w-full items-center gap-2 rounded-sm px-2 py-1.5 text-xs text-popover-foreground hover:bg-accent hover:text-accent-foreground transition-colors"
                aria-label={action.label}
              >
                {icon}
                {action.label}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

/** Node footer with mode-dependent action buttons. */
export const NodeActions = forwardRef<HTMLDivElement, NodeActionsProps>(
  (
    {
      mode = "read",
      onSettingsClick,
      onLinkStageClick,
      onDisplayClick,
      onSubmitClick,
      onMonitorClick,
      customActions,
      onActionClick,
      className,
    },
    ref,
  ) => {
    if (customActions && customActions.length > 0) {
      const [first, ...rest] = customActions;
      const handleClick = onActionClick ?? (() => {});
      return (
        <div
          ref={ref}
          className={cn("nodrag flex items-center justify-between border-t px-3 py-2", className)}
        >
          <ActionButton action={first} onClick={handleClick} />
          {rest.length === 1 && <ActionButton action={rest[0]} onClick={handleClick} />}
          {rest.length > 1 && <ActionsDropdown actions={rest} onClick={handleClick} />}
        </div>
      );
    }

    return (
      <div
        ref={ref}
        className={cn("nodrag flex items-center justify-between border-t px-3 py-2", className)}
      >
        {mode === "edit" && (
          <>
            <button
              type="button"
              onClick={onSettingsClick}
              className={btnClass}
              aria-label="Settings"
            >
              <Settings className="h-3 w-3" />
              Settings
            </button>
            <button
              type="button"
              onClick={onLinkStageClick}
              className={btnClass}
              aria-label="Link stage"
            >
              <Plus className="h-3 w-3" />
              Link stage
            </button>
          </>
        )}
        {mode === "read" && (
          <button type="button" onClick={onDisplayClick} className={btnClass} aria-label="Display">
            <Eye className="h-3 w-3" />
            Display
          </button>
        )}
        {mode === "submit" && (
          <>
            <button type="button" onClick={onSubmitClick} className={btnClass} aria-label="Submit">
              <Send className="h-3 w-3" />
              Submit
            </button>
            <button
              type="button"
              onClick={onMonitorClick}
              className={btnClass}
              aria-label="Monitor"
            >
              <Activity className="h-3 w-3" />
              Monitor
            </button>
          </>
        )}
      </div>
    );
  },
);

NodeActions.displayName = "NodeActions";
