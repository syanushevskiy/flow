import { forwardRef } from "react";
import type { NodeExecution } from "com.db.tws.xsight.flow.api";
import { cn } from "../../lib/cn";
import {
  CONTEXT_PREVIEW_ROW_LIMIT,
  contextCellsFromDisplay,
  formatContextCount,
  totalContextCount,
} from "./node-context.utils";

/** Status-dot colour per canonical status; anything else renders muted. */
const DOT_CLASSES: Record<string, string> = {
  failed: "bg-node-failed",
  running: "bg-node-running",
  success: "bg-node-success",
};

export interface NodeContextPreviewProps {
  execution: NodeExecution;
  /**
   * The node's authored `ContextDisplay` (arrives untyped off React Flow
   * `data`). Row values render exclusively through
   * {@link contextCellsFromDisplay} — undeclared keys never render.
   */
  display?: unknown;
  /** Row click → context selection. Rows are inert when omitted. */
  onSelectContext?: (contextId: string) => void;
  /** "Open full list" click — the host opens its paginated table. */
  onOpenFullList?: () => void;
  className?: string;
}

/**
 * Click-pinned preview of a node's execution contexts: up to
 * {@link CONTEXT_PREVIEW_ROW_LIMIT} rows (host-ordered, failures first by
 * convention), a "+N more" line derived from authoritative counts, and the
 * handoff link to the host's full paginated table. Pure overlay content —
 * rendered inside a `NodeToolbar` portal, it never affects node geometry
 * or ELK layout.
 */
export const NodeContextPreview = forwardRef<HTMLDivElement, NodeContextPreviewProps>(
  function NodeContextPreview(
    { execution, display, onSelectContext, onOpenFullList, className },
    ref,
  ) {
    const rows = (execution.preview ?? []).slice(0, CONTEXT_PREVIEW_ROW_LIMIT);
    const total = totalContextCount(execution.counts ?? []);
    const more = Math.max(0, total - rows.length);

    return (
      <div
        ref={ref}
        data-context-preview
        data-context-ui
        role="dialog"
        aria-label="Execution contexts"
        className={cn(
          "nodrag nopan w-64 rounded-md border bg-card text-card-foreground shadow-md",
          className,
        )}
      >
        <ul className="max-h-56 overflow-y-auto p-1">
          {rows.length === 0 && (
            <li className="px-2 py-1.5 text-xs text-muted-foreground">No context rows provided</li>
          )}
          {rows.map((row) => {
            const cells = contextCellsFromDisplay(display, row.values);
            return (
              <li key={row.contextId}>
                <button
                  type="button"
                  data-context-row={row.contextId}
                  disabled={!onSelectContext}
                  className={cn(
                    "flex w-full flex-col gap-0.5 rounded px-2 py-1.5 text-left text-xs",
                    onSelectContext &&
                      "hover:bg-accent focus-visible:bg-accent focus-visible:outline-none",
                  )}
                  onClick={(e) => {
                    e.stopPropagation();
                    onSelectContext?.(row.contextId);
                  }}
                >
                  <span className="flex items-center gap-1.5">
                    <span
                      aria-hidden
                      data-status-dot={row.status ?? "none"}
                      className={cn(
                        "h-1.5 w-1.5 shrink-0 rounded-full",
                        DOT_CLASSES[row.status ?? ""] ?? "bg-muted-foreground/50",
                      )}
                    />
                    <span className="truncate font-medium">{row.label ?? row.contextId}</span>
                    {row.status && (
                      <span className="ml-auto shrink-0 text-[10px] text-muted-foreground">
                        {row.status}
                      </span>
                    )}
                  </span>
                  {cells.length > 0 && (
                    <span className="flex flex-wrap gap-x-2 pl-3 text-[10px] text-muted-foreground">
                      {cells.map((cell) => (
                        <span key={cell.key} data-context-cell={cell.key}>
                          <span className="uppercase tracking-wide">{cell.label}</span>{" "}
                          <span className="text-foreground">{cell.value}</span>
                        </span>
                      ))}
                    </span>
                  )}
                </button>
              </li>
            );
          })}
        </ul>
        {(more > 0 || onOpenFullList) && (
          <div className="flex items-center justify-between gap-2 border-t px-2 py-1.5 text-[11px]">
            {more > 0 ? (
              <span data-context-more className="text-muted-foreground">
                +{formatContextCount(more)} more
              </span>
            ) : (
              <span />
            )}
            {onOpenFullList && (
              <button
                type="button"
                data-context-open-full
                className="font-medium text-primary hover:underline focus-visible:underline focus-visible:outline-none"
                onClick={(e) => {
                  e.stopPropagation();
                  onOpenFullList();
                }}
              >
                Open full list ↗
              </button>
            )}
          </div>
        )}
      </div>
    );
  },
);

NodeContextPreview.displayName = "NodeContextPreview";
