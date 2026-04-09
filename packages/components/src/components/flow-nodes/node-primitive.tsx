import { forwardRef } from "react";
import { Handle, Position } from "@xyflow/react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "../../lib/cn";

/** Variants for the root node container. */
export const baseNodeVariants = cva(
  "relative w-[240px] rounded-lg border bg-card shadow-sm text-card-foreground",
  {
    variants: {
      variant: {
        default: "",
        initiation: "border-l-4 border-l-node-initiation",
        ending: "border-r-4 border-r-node-ending",
      },
      selected: {
        true: "ring-2 ring-primary",
        false: "",
      },
    },
    defaultVariants: {
      variant: "default",
      selected: false,
    },
  },
);

/** Minimal flow-node shell: styled container, React Flow handles, and a children slot. */
export interface NodePrimitiveProps extends React.HTMLAttributes<HTMLDivElement> {
  /** Unique node identifier (passed through to React Flow handles). */
  nodeId: string;
  /** Whether the node is currently selected in the flow. */
  selected?: boolean;
  /** Show the right-side source handle. */
  showSourceHandle?: boolean;
  /** Show the left-side target handle. */
  showTargetHandle?: boolean;
  /** Pixel offset applied to handles (e.g. to clear a status ring). */
  handleOffset?: number;
  /** Visual variant controlling the node's border accent. */
  variant?: VariantProps<typeof baseNodeVariants>["variant"];
}

export const NodePrimitive = forwardRef<HTMLDivElement, NodePrimitiveProps>(
  (
    {
      children,
      className,
      selected = false,
      showSourceHandle = true,
      showTargetHandle = true,
      handleOffset = 0,
      style,
      variant,
      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      nodeId,
      ...rest
    },
    ref,
  ) => {
    return (
      <div
        ref={ref}
        className={cn(baseNodeVariants({ variant, selected }), className)}
        style={style}
        data-selected={selected || undefined}
        data-variant={variant ?? "default"}
        {...rest}
      >
        {showTargetHandle && (
          <Handle
            type="target"
            position={Position.Left}
            style={handleOffset ? { left: -handleOffset } : undefined}
          />
        )}

        {children}

        {showSourceHandle && (
          <Handle
            type="source"
            position={Position.Right}
            style={handleOffset ? { right: -handleOffset } : undefined}
          />
        )}
      </div>
    );
  },
);

NodePrimitive.displayName = "NodePrimitive";
