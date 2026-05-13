// Vendored from https://ui.reactflow.dev/registry/node-appendix.json
// Modifications: relative import (../../lib/cn) instead of @/lib/utils alias.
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
        left: "-left-full -mx-1",
        right: "left-full mx-1",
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
