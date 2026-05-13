import { MessageSquare } from "lucide-react";
import { Button } from "../button";
import { useAppendix } from "./appendix-context";
import { cn } from "../../lib/cn";

export interface NodeAppendixToggleProps {
  nodeId: string;
  className?: string;
}

/**
 * Per-node icon button that flips the appendix visibility for *this* node.
 * Renders only when the surrounding {@link AppendixContext} provides an
 * `onToggle` dispatcher — read-only contexts (default, unit tests) keep
 * the header clean.
 */
export function NodeAppendixToggle({ nodeId, className }: NodeAppendixToggleProps) {
  const ctx = useAppendix();
  if (!ctx.onToggle) return null;
  const active = ctx.enabledFor(nodeId);
  return (
    <Button
      type="button"
      variant="ghost"
      size="icon"
      className={cn("h-6 w-6", className)}
      aria-label="Toggle appendix"
      aria-pressed={active}
      data-testid={`node-appendix-toggle-${nodeId}`}
      onClick={() => ctx.onToggle?.(nodeId)}
    >
      <MessageSquare className={cn("h-3.5 w-3.5", active && "text-primary")} />
    </Button>
  );
}
