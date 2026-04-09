import { forwardRef } from "react";
import { Settings, Plus, Eye, Send, Activity } from "lucide-react";
import { cn } from "../../lib/cn";

/** Operating mode that determines which action buttons a node displays. */
export type NodeMode = "edit" | "readable" | "submit";

/** Props for the node footer action buttons. */
export interface NodeActionsProps {
  /** Which button set to render (default `"edit"`). */
  mode?: NodeMode;
  /** Called when the Settings button is clicked (edit mode). */
  onSettingsClick?: () => void;
  /** Called when the Link stage button is clicked (edit mode). */
  onLinkStageClick?: () => void;
  /** Called when the Display button is clicked (readable mode). */
  onDisplayClick?: () => void;
  /** Called when the Submit button is clicked (submit mode). */
  onSubmitClick?: () => void;
  /** Called when the Monitor button is clicked (submit mode). */
  onMonitorClick?: () => void;
  /** Additional CSS classes merged onto the root element. */
  className?: string;
}

const btnClass =
  "flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground transition-colors";

/** Node footer with mode-dependent action buttons. */
export const NodeActions = forwardRef<HTMLDivElement, NodeActionsProps>(
  (
    {
      mode = "edit",
      onSettingsClick,
      onLinkStageClick,
      onDisplayClick,
      onSubmitClick,
      onMonitorClick,
      className,
    },
    ref,
  ) => {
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
        {mode === "readable" && (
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
