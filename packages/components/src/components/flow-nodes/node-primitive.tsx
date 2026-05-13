import { forwardRef, type CSSProperties } from "react";
import { Handle, Position } from "@xyflow/react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "../../lib/cn";
import { useHandleOrientation } from "./handle-orientation-context";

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
  /** Show the source handle (right in horizontal, bottom in vertical). */
  showSourceHandle?: boolean;
  /** Show the target handle (left in horizontal, top in vertical). */
  showTargetHandle?: boolean;
  /** Pixel offset applied to handles (e.g. to clear a status ring). */
  handleOffset?: number;
  /** Visual variant controlling the node's border accent. */
  variant?: VariantProps<typeof baseNodeVariants>["variant"];
}

function offsetStyle(position: Position, offset: number): CSSProperties | undefined {
  if (!offset) return undefined;
  switch (position) {
    case Position.Left:
      return { left: -offset };
    case Position.Right:
      return { right: -offset };
    case Position.Top:
      return { top: -offset };
    case Position.Bottom:
      return { bottom: -offset };
  }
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
      nodeId,
      ...rest
    },
    ref,
  ) => {
    const { target, source } = useHandleOrientation();

    return (
      <div
        ref={ref}
        className={cn(baseNodeVariants({ variant, selected }), className)}
        style={style}
        data-selected={selected || undefined}
        data-variant={variant ?? "default"}
        data-node-id={nodeId}
        {...rest}
      >
        {showTargetHandle && (
          <Handle type="target" position={target} style={offsetStyle(target, handleOffset)} />
        )}

        {children}

        {showSourceHandle && (
          <Handle type="source" position={source} style={offsetStyle(source, handleOffset)} />
        )}
      </div>
    );
  },
);

NodePrimitive.displayName = "NodePrimitive";
