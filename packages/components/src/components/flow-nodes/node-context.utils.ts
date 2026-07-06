import type { NodeStatusCount } from "com.db.tws.xsight.flow.api";

/**
 * Rows the on-node context preview shows before deferring to the host's
 * paginated table ("+N more" / "Open full list"). Distinct from core's
 * `CONTEXT_PREVIEW_HARD_CAP` (the sanitizer's wire-level clamp): this is
 * the render budget, the cap is the safety net.
 */
export const CONTEXT_PREVIEW_ROW_LIMIT = 5;

/** One rendered cell of a preview row, produced by the declaration gate. */
export interface ContextCell {
  key: string;
  /** Column header — the declared `label`, falling back to `key`. */
  label: string;
  value: string;
}

/**
 * The declaration gate: projects a context row's `values` through the
 * node's authored `ContextDisplay` columns. Only declared keys emit a
 * cell, in column order — an undeclared value key NEVER renders, no matter
 * what the host stuffed into the overlay. This single function is where
 * that doctrine is enforced; components render its output and must not
 * iterate `values` directly.
 *
 * Tolerant of unknown input (both arguments arrive off the untyped React
 * Flow `data` bag): anything malformed yields no cells.
 */
export function contextCellsFromDisplay(display: unknown, values: unknown): ContextCell[] {
  if (!display || typeof display !== "object") return [];
  const columns = (display as { columns?: unknown }).columns;
  if (!Array.isArray(columns)) return [];
  const bag =
    values && typeof values === "object" ? (values as Record<string, unknown>) : undefined;

  return columns.flatMap((column): ContextCell[] => {
    if (!column || typeof column !== "object") return [];
    const { key, label } = column as { key?: unknown; label?: unknown };
    if (typeof key !== "string" || key === "") return [];
    const value = bag?.[key];
    if (typeof value !== "string") return [];
    return [{ key, label: typeof label === "string" && label !== "" ? label : key, value }];
  });
}

/**
 * Canonical display rank: failures first (ops users hunt failures), then
 * running, then success, then everything else in the host's order. The
 * sort is stable, so unknown statuses keep their relative host order.
 */
const STATUS_DISPLAY_RANK: Record<string, number> = { failed: 0, running: 1, success: 2 };

const rankOf = (status: string): number => STATUS_DISPLAY_RANK[status] ?? 3;

/** Orders status counts for display — see {@link STATUS_DISPLAY_RANK}. */
export function orderStatusCounts(counts: readonly NodeStatusCount[]): NodeStatusCount[] {
  return [...counts].sort((a, b) => rankOf(a.status) - rankOf(b.status));
}

/**
 * Contexts that reached this node — `sum(counts)`. The wire carries no
 * separate total on purpose: a stored derivable is a consistency bug
 * waiting to happen.
 */
export function totalContextCount(counts: readonly NodeStatusCount[]): number {
  return counts.reduce((sum, entry) => sum + entry.count, 0);
}

/** `1247` → `"1,247"` — hundreds of contexts are normal, keep counts readable. */
export function formatContextCount(count: number): string {
  return count.toLocaleString("en-US");
}

/** Plain-language aggregate, e.g. `"5 failed / 3 running / 10 success"`. */
export function summarizeStatusCounts(counts: readonly NodeStatusCount[]): string {
  return orderStatusCounts(counts)
    .filter((entry) => entry.count > 0)
    .map((entry) => `${formatContextCount(entry.count)} ${entry.status}`)
    .join(" / ");
}
