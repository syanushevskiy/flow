import { forwardRef } from "react";
import { cva } from "class-variance-authority";
import { cn } from "../../lib/cn";
import { STATUS_TAGS, type RingStatus } from "./status-ring";

/** Variants for the inline status tag displayed on nodes with a ring status. */
export const statusTagVariants = cva(
  // `transition-colors` eases the label's colour on a status flip
  // (e.g. Attempted→Failed) rather than snapping; instant under reduced
  // motion. The one-shot failure *flash* lives on the ring, not here — the
  // tag stays a calm colour fade so a failure isn't emphasised twice.
  "inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ring-1 ring-inset transition-colors motion-reduce:transition-none",
  {
    variants: {
      status: {
        success: "bg-node-success/10 text-node-success ring-node-success/30",
        running: "bg-node-running/10 text-node-running ring-node-running/30",
        failed: "bg-node-failed/10 text-node-failed ring-node-failed/30",
      },
    },
  },
);

/** Props for the node status badge. */
export interface NodeStatusTagProps {
  /** The ring status determining badge color. */
  status: RingStatus;
  /** Override the default label (e.g. "Completed", "Failed", "Attempted"). */
  label?: string;
  /** Additional CSS classes merged onto the root element. */
  className?: string;
}

/** Inline status badge rendered inside a flow node. */
export const NodeStatusTag = forwardRef<HTMLDivElement, NodeStatusTagProps>(
  ({ status, label, className }, ref) => {
    return (
      <div ref={ref} className={cn("flex justify-end px-3 -mt-1", className)}>
        <span className={statusTagVariants({ status })}>{label ?? STATUS_TAGS[status].label}</span>
      </div>
    );
  },
);

NodeStatusTag.displayName = "NodeStatusTag";
