import type { MouseEvent } from "react";
import { ArrowLeft } from "lucide-react";
import { Panel, type PanelProps } from "@xyflow/react";
import { Button } from "./button";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "./tooltip";
import { cn } from "../lib/cn";

export interface ParentFlowPillProps extends Omit<PanelProps, "children" | "onClick"> {
  /** The parent flow's display name (shown in the pill). */
  name: string;
  /**
   * Called when the user clicks the pill — the editor wraps this to
   * emit `FLOW_BACK`. `origin` is the screen-space click point used to
   * anchor the iris transition overlay.
   */
  onBack: (origin: { x: number; y: number }) => void;
}

/**
 * Floating "← Back to {name}" pill rendered in the canvas when the
 * loaded `FlowDocument` carries a `parent` reference. Clicking it asks
 * the host to restore the parent flow (the editor emits `FLOW_BACK`
 * with the parent's `flowId`).
 *
 * Lives outside `flow.data` deliberately — this is navigation chrome,
 * not flow content. It cannot be selected, edited, or deleted, and
 * survives Discard Changes.
 */
export function ParentFlowPill({ className, name, onBack, ...props }: ParentFlowPillProps) {
  const handleClick = (e: MouseEvent<HTMLButtonElement>) => {
    onBack({ x: e.clientX, y: e.clientY });
  };
  return (
    <Panel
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
              onClick={handleClick}
              aria-label={`Back to ${name}`}
              className="gap-1.5 rounded-full px-3"
            >
              <ArrowLeft className="h-4 w-4" />
              <span className="text-xs">Back to {name}</span>
            </Button>
          </TooltipTrigger>
          <TooltipContent>Return to the parent flow</TooltipContent>
        </Tooltip>
      </TooltipProvider>
    </Panel>
  );
}
