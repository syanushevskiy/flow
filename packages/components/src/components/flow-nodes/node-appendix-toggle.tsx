import { MessageSquare } from "lucide-react";
import { Button } from "../button";
import { useAppendix } from "./appendix-context";
import { cn } from "../../lib/cn";

export interface NodeAppendixToggleProps {
  nodeId: string;
  className?: string;
}

/**
 * Per-node icon button that flips the appendix visibility for *this* node,
 * overriding the global Appendix toggle. Renders only when the surrounding
 * {@link AppendixContext} provides an `onToggle` dispatcher — read-only
 * contexts (default, unit tests) keep the header clean.
 *
 * De-emphasised at rest (low opacity) so it doesn't clutter a dense canvas;
 * it comes to full strength on node hover (`group-hover/node`), keyboard
 * focus, while this node's appendix is showing, or when the node is selected
 * (the parent passes `opacity-100` via `className`). It stays in the DOM and
 * keyboard-focusable in every state, so it remains discoverable and
 * automatable. The `title`/`aria-label` describe the action in plain language
 * rather than the internal "appendix" term.
 */
export function NodeAppendixToggle({ nodeId, className }: NodeAppendixToggleProps) {
  const ctx = useAppendix();
  if (!ctx.onToggle) return null;
  const active = ctx.enabledFor(nodeId);
  const label = active ? "Hide this node's details" : "Show this node's details";
  return (
    <Button
      type="button"
      variant="ghost"
      size="icon"
      className={cn(
        // `nodrag`/`nopan` keep React Flow from dragging/panning the canvas
        // when this button is the pointer target.
        "nodrag nopan h-6 w-6 opacity-50 transition-opacity group-hover/node:opacity-100 focus-visible:opacity-100",
        active && "opacity-100",
        className,
      )}
      aria-label={label}
      title={label}
      aria-pressed={active}
      data-testid={`node-appendix-toggle-${nodeId}`}
      onPointerDown={(e) => e.stopPropagation()}
      onClick={(e) => {
        // Toggle ONLY the appendix. Stop the event before it reaches React
        // Flow's node-select handler, which would otherwise select the node
        // and open the Properties drawer.
        e.stopPropagation();
        ctx.onToggle?.(nodeId);
      }}
    >
      <MessageSquare className={cn("h-3.5 w-3.5", active && "text-primary")} />
    </Button>
  );
}
