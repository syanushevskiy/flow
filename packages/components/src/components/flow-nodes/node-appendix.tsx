// Vendored from https://ui.reactflow.dev/registry/node-appendix.json
// Modifications:
//  - relative import (../../lib/cn) instead of @/lib/utils alias
//  - left/right variants pin `top-0` so a side appendix aligns its top edge
//    with the top of the node. The upstream variants only set the
//    horizontal offset, which lets the absolute element fall to the bottom
//    of the parent (it inherits source-order placement). Pinning `top-0`
//    is the standard vertical-stack-side panel pattern and matches what
//    users expect when they read "appendix on the right".
//  - all four variants use the larger `m{x,y}-6` (24 px) gap instead of the
//    upstream `m{x,y}-1` (4 px). 24 px clears the outer status ring
//    footprint (RING_GAP 20 + RING_STROKE 2 = 22 px) so the appendix
//    panel doesn't sit on top of the ring on ring-bearing nodes. The
//    matching ELK reservation lives in `computeAppendixBounds`.
//  - renders an optional MessageSquare connector badge (see
//    {@link NodeAppendixConnector}) in the gap between node and appendix.
//    The icon echoes the toolbar's Appendix toggle so users associate the
//    rendered panel with the control that produced it.
import type { ComponentProps } from "react";
import { MessageSquare } from "lucide-react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "../../lib/cn";

const appendixVariants = cva(
  "node-appendix absolute flex w-full flex-col items-center rounded-md border bg-card p-1 text-card-foreground",
  {
    variants: {
      position: {
        top: "-translate-y-full -my-6",
        bottom: "top-full my-6",
        left: "-left-full -mx-6 top-0",
        right: "left-full mx-6 top-0",
      },
    },
    defaultVariants: {
      position: "top",
    },
  },
);

export type AppendixPosition = "top" | "bottom" | "left" | "right";

export interface NodeAppendixProps
  extends ComponentProps<"div">,
    VariantProps<typeof appendixVariants> {
  className?: string;
  position?: AppendixPosition;
  /** When `true` (default), renders the MessageSquare connector badge in the gap. */
  showConnector?: boolean;
}

/**
 * Small circular badge that visually bridges the node and its appendix.
 * Placed in the 24 px gap between them (always pointed *at* the node's
 * attach edge) so the appendix reads as a labelled callout rather than a
 * floating panel. Uses the MessageSquare icon to mirror the toolbar
 * Appendix toggle.
 *
 * Positioned in absolute coords on the appendix's own coordinate system —
 * the appendix is already absolute relative to the node, so the badge sits
 * in the right place without any extra DOM scaffolding.
 */
const CONNECTOR_VARIANTS: Record<AppendixPosition, string> = {
  top: "left-1/2 -translate-x-1/2 -bottom-3.5",
  bottom: "left-1/2 -translate-x-1/2 -top-3.5",
  left: "top-1/2 -translate-y-1/2 -right-3.5",
  right: "top-1/2 -translate-y-1/2 -left-3.5",
};

function NodeAppendixConnector({ position }: { position: AppendixPosition }) {
  return (
    <span
      data-testid="node-appendix-connector"
      className={cn(
        "absolute flex h-4 w-4 items-center justify-center rounded-full border bg-card text-muted-foreground shadow-sm",
        CONNECTOR_VARIANTS[position],
      )}
      aria-hidden="true"
    >
      <MessageSquare className="h-2.5 w-2.5" />
    </span>
  );
}

export function NodeAppendix({
  children,
  className,
  position,
  showConnector = true,
  ...props
}: NodeAppendixProps) {
  const resolvedPosition: AppendixPosition = position ?? "top";
  return (
    <div className={cn(appendixVariants({ position }), className)} {...props}>
      {showConnector && <NodeAppendixConnector position={resolvedPosition} />}
      {children}
    </div>
  );
}
