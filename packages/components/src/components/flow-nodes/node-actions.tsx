import { forwardRef, type MouseEvent, type PointerEvent } from "react";
import { Settings, Plus, Eye, Send, Activity, MoreHorizontal } from "lucide-react";
import type { FlowMode, FlowNodeAction } from "com.db.tws.xsight.flow.api";
import { cn } from "../../lib/cn";
import { actionIconMap } from "./action-icon-map";
import { useActionsDropdown } from "./hooks/use-actions-dropdown";

const btnClass =
  "flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground transition-colors";

/**
 * A node's buttons are commands for the host, not a way to pick the node:
 * a press on one stops here, so it never selects the node and opens its
 * Properties form — which would cover the Actions menu (the form is drawn
 * above the whole graph). Same as the context chip. The footer carries
 * `data-node-actions`, so an already open form closes on such a press.
 */
const keepOffNode = (e: PointerEvent | MouseEvent) => e.stopPropagation();

/** A click handler that runs `handler` without the click selecting the node. */
const onlyThis = (handler?: () => void) => (e: MouseEvent) => {
  e.stopPropagation();
  handler?.();
};

/** Resolve an icon name to a sized lucide element, or `null` if unknown. */
function resolveIcon(name?: string) {
  if (!name) return null;
  const Icon = actionIconMap[name];
  return Icon ? <Icon className="h-3 w-3" /> : null;
}

/** Props for {@link ActionButton}. */
export interface ActionButtonProps {
  action: FlowNodeAction;
  onClick: (actionId: string) => void;
}

/** Renders a single custom action as a button. */
export function ActionButton({ action, onClick }: ActionButtonProps) {
  const icon = resolveIcon(action.icon);
  return (
    <button
      type="button"
      onPointerDown={keepOffNode}
      onClick={onlyThis(() => onClick(action.actionId))}
      className={btnClass}
      aria-label={action.label}
    >
      {icon}
      {action.label}
    </button>
  );
}

/** Props for {@link ActionsDropdown}. */
export interface ActionsDropdownProps {
  actions: FlowNodeAction[];
  onClick: (actionId: string) => void;
}

/** Dropdown that shows overflow actions (from the second action onwards). */
export function ActionsDropdown({ actions, onClick }: ActionsDropdownProps) {
  const { open, toggle, close, containerRef, triggerRef } = useActionsDropdown();

  return (
    <div ref={containerRef} className="relative">
      <button
        ref={triggerRef}
        type="button"
        onPointerDown={keepOffNode}
        onClick={onlyThis(toggle)}
        className={btnClass}
        aria-label="Actions"
        aria-haspopup="menu"
        aria-expanded={open}
      >
        <MoreHorizontal className="h-3 w-3" />
        Actions
      </button>
      {open && (
        <div
          role="menu"
          className="absolute bottom-full right-0 mb-1 min-w-[140px] rounded-md border bg-popover p-1 shadow-md z-50"
        >
          {actions.map((action) => {
            const icon = resolveIcon(action.icon);
            return (
              <button
                key={action.actionId}
                type="button"
                role="menuitem"
                onPointerDown={keepOffNode}
                onClick={onlyThis(() => {
                  onClick(action.actionId);
                  close();
                })}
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
          data-node-actions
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
        data-node-actions
        className={cn("nodrag flex items-center justify-between border-t px-3 py-2", className)}
      >
        {mode === "edit" && (
          <>
            <button
              type="button"
              onPointerDown={keepOffNode}
              onClick={onlyThis(onSettingsClick)}
              className={btnClass}
              aria-label="Settings"
            >
              <Settings className="h-3 w-3" />
              Settings
            </button>
            <button
              type="button"
              onPointerDown={keepOffNode}
              onClick={onlyThis(onLinkStageClick)}
              className={btnClass}
              aria-label="Link stage"
            >
              <Plus className="h-3 w-3" />
              Link stage
            </button>
          </>
        )}
        {mode === "read" && (
          <button
            type="button"
            onPointerDown={keepOffNode}
            onClick={onlyThis(onDisplayClick)}
            className={btnClass}
            aria-label="Display"
          >
            <Eye className="h-3 w-3" />
            Display
          </button>
        )}
        {mode === "submit" && (
          <>
            <button
              type="button"
              onPointerDown={keepOffNode}
              onClick={onlyThis(onSubmitClick)}
              className={btnClass}
              aria-label="Submit"
            >
              <Send className="h-3 w-3" />
              Submit
            </button>
            <button
              type="button"
              onPointerDown={keepOffNode}
              onClick={onlyThis(onMonitorClick)}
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
