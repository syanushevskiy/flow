// Vendored from https://ui.reactflow.dev/registry/node-appendix.json
// Modifications:
//  - relative import (../../lib/cn) instead of @/lib/utils alias
//  - left/right variants pin `top-0` so a side appendix aligns its top edge
//    with the top of the node. The upstream variants only set the
//    horizontal offset, which lets the absolute element fall to the bottom
//    of the parent (it inherits source-order placement). Pinning `top-0`
//    is the standard vertical-stack-side panel pattern and matches what
//    users expect when they read "appendix on the right".
import type { ComponentProps } from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "../../lib/cn";

const appendixVariants = cva(
  "node-appendix absolute flex w-full flex-col items-center rounded-md border bg-card p-1 text-card-foreground",
  {
    variants: {
      position: {
        top: "-translate-y-full -my-1",
        bottom: "top-full my-1",
        left: "-left-full -mx-1 top-0",
        right: "left-full mx-1 top-0",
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
}

export function NodeAppendix({ children, className, position, ...props }: NodeAppendixProps) {
  return (
    <div className={cn(appendixVariants({ position }), className)} {...props}>
      {children}
    </div>
  );
}
