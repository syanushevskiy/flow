import { Eye, X } from "lucide-react";
import { Panel, type PanelProps } from "@xyflow/react";
import { Button } from "./button";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "./tooltip";
import { cn } from "../lib/cn";

export interface ContextFocusPillProps extends Omit<PanelProps, "children" | "onClick"> {
  /** The focused context's human label (e.g. `"Payment #4711"`). */
  label: string;
  /** Called when the user exits focus — the editor emits `CONTEXT_BACK`. */
  onBack: () => void;
}

/**
 * Floating "Viewing {label}" pill rendered while the flow is focused on a
 * single execution context (`ExecutionState.focus` present). The one-click
 * way back to the aggregate view — focus mode without a visible exit is a
 * support ticket. Mirrors {@link ParentFlowPill}: navigation chrome, not
 * flow content.
 */
export function ContextFocusPill({ className, label, onBack, ...props }: ContextFocusPillProps) {
  return (
    <Panel
      data-context-focus-pill
      className={cn(
        "bg-primary-foreground text-foreground rounded-full border shadow-sm",
        className,
      )}
      {...props}
    >
      <TooltipProvider>
        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={onBack}
              aria-label={`Stop viewing ${label} and show all contexts`}
              className="gap-1.5 rounded-full px-3"
            >
              <Eye className="h-4 w-4" />
              <span className="text-xs">
                Viewing <span className="font-medium">{label}</span>
              </span>
              <X className="h-3.5 w-3.5 opacity-60" />
            </Button>
          </TooltipTrigger>
          <TooltipContent>Back to all contexts</TooltipContent>
        </Tooltip>
      </TooltipProvider>
    </Panel>
  );
}
