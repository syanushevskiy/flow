import { forwardRef } from "react";
import type { NodeStatusCount } from "com.db.tws.xsight.flow.api";
import { cn } from "../../lib/cn";
import { formatContextCount, orderStatusCounts, summarizeStatusCounts } from "./node-context.utils";

/**
 * Per-status text emphasis inside the chip. Failures are the loudest —
 * ops users hunt failures; successes are wallpaper. Statuses outside the
 * canonical three render muted (they still count, they just don't shout).
 */
const SEGMENT_CLASSES: Record<string, string> = {
  failed: "text-node-failed font-semibold",
  running: "text-node-running",
  success: "text-node-success",
};

export interface NodeContextChipProps {
  counts: readonly NodeStatusCount[];
  /** Whether the preview this chip controls is currently pinned open. */
  expanded?: boolean;
  onToggle?: () => void;
  className?: string;
}

/**
 * Segmented aggregate chip for a multi-context node — "5 failed · 3
 * running · 10 success", failures first. Renders in the status-tag slot
 * and doubles as the visible click target that pins the context preview
 * open (never hover-only: untestable, dead on touch).
 */
export const NodeContextChip = forwardRef<HTMLButtonElement, NodeContextChipProps>(
  ({ counts, expanded = false, onToggle, className }, ref) => {
    const segments = orderStatusCounts(counts).filter((entry) => entry.count > 0);
    return (
      <button
        ref={ref}
        type="button"
        data-context-chip
        data-context-ui
        aria-expanded={expanded}
        aria-haspopup="dialog"
        aria-label={`Execution contexts: ${summarizeStatusCounts(counts) || "none"}`}
        title="Show execution contexts"
        className={cn(
          // nodrag/nopan: clicking the chip must not drag the node or pan
          // the canvas; stopPropagation below keeps it from selecting the
          // node and opening the Properties drawer.
          "nodrag nopan inline-flex items-center gap-1 rounded-full border bg-card px-2 py-0.5 text-xs shadow-sm",
          "hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
          expanded && "ring-1 ring-ring",
          className,
        )}
        onPointerDown={(e) => e.stopPropagation()}
        onClick={(e) => {
          e.stopPropagation();
          onToggle?.();
        }}
      >
        {segments.length === 0 ? (
          <span className="text-muted-foreground">0 contexts</span>
        ) : (
          segments.map((entry, i) => (
            <span key={`${entry.status}-${i}`} className="inline-flex items-center gap-1">
              {i > 0 && <span className="text-muted-foreground/60">·</span>}
              <span
                data-status-segment={entry.status}
                className={SEGMENT_CLASSES[entry.status] ?? "text-muted-foreground"}
              >
                {formatContextCount(entry.count)} {entry.status}
              </span>
            </span>
          ))
        )}
      </button>
    );
  },
);

NodeContextChip.displayName = "NodeContextChip";
