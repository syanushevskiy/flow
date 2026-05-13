/** A single labelled row inside a {@link NodeAppendix}. */
export interface AppendixEntry {
  /** Displayed before the value as the row key. */
  label: string;
  /** Free-form text. With `type: "pre"` or `"sql"`, newlines (`\n`) are preserved. */
  value: string;
  /**
   * Rendering hint:
   *  - `"text"` — inline, single line.
   *  - `"pre"` — monospace block; whitespace and newlines preserved.
   *  - `"sql"` — monospace block with SQL syntax colouring (keywords,
   *    strings, comments, numbers). Same height-budget as `"pre"`.
   */
  type: "text" | "pre" | "sql";
}

const APPENDIX_TYPES = new Set(["text", "pre", "sql"]);

/**
 * Type-guard: does this value look like a structured appendix entry?
 * Used to detect appendix rows inside a node's `data` object without
 * tangling with the rest of the data shape.
 */
export function isAppendixEntry(value: unknown): value is AppendixEntry {
  if (!value || typeof value !== "object") return false;
  const v = value as { label?: unknown; value?: unknown; type?: unknown };
  return (
    typeof v.label === "string" &&
    typeof v.value === "string" &&
    typeof v.type === "string" &&
    APPENDIX_TYPES.has(v.type)
  );
}

/**
 * Walks `data` (typically `node.data`) and returns every value that matches
 * the {@link AppendixEntry} shape, in declaration order. Non-matching keys
 * are ignored — `data` can mix appendix rows with arbitrary other fields.
 */
export function extractAppendixEntries(data: unknown): AppendixEntry[] {
  if (!data || typeof data !== "object") return [];
  return Object.values(data as Record<string, unknown>).filter(isAppendixEntry);
}

/**
 * Visual measurement constants for {@link estimateAppendixHeight}. Kept
 * in one place so layout overrides line up with what the renderer
 * actually paints — keep these in sync with `NodeAppendixList`'s
 * Tailwind classes if they ever change.
 */
const APPENDIX_TEXT_ROW_HEIGHT_PX = 18;
const APPENDIX_PRE_LINE_HEIGHT_PX = 16;
/** dt label + per-row gap. Added once per entry. */
const APPENDIX_ROW_OVERHEAD_PX = 16;
/** dl padding (px-1 py-0.5) + container border / shadow approximation. */
const APPENDIX_CONTAINER_PADDING_PX = 12;
/** Spacing between the appendix and the node body (`my-1` / `mx-1`). */
const APPENDIX_GAP_PX = 8;

function countLines(value: string): number {
  // `\n` separator: empty string → 1 line, "a\nb" → 2 lines.
  let lines = 1;
  for (let i = 0; i < value.length; i++) {
    if (value.charCodeAt(i) === 10) lines++;
  }
  return lines;
}

/**
 * Pixel-height estimate for an appendix rendered with these entries. Pure
 * function — independent of DOM or React. Used by the layout pipeline to
 * inflate node bounds before running ELK so the layout reserves space for
 * the appendix and adjacent nodes don't visually collide with it.
 *
 * Returns `0` when there are no entries (no appendix renders).
 */
export function estimateAppendixHeight(entries: readonly AppendixEntry[]): number {
  if (entries.length === 0) return 0;
  let total = APPENDIX_CONTAINER_PADDING_PX + APPENDIX_GAP_PX;
  for (const entry of entries) {
    total += APPENDIX_ROW_OVERHEAD_PX;
    // `sql` is rendered as a multiline monospace block exactly like `pre` —
    // only the foreground colouring differs. Same line-count math.
    if (entry.type === "pre" || entry.type === "sql") {
      total += countLines(entry.value) * APPENDIX_PRE_LINE_HEIGHT_PX;
    } else {
      total += APPENDIX_TEXT_ROW_HEIGHT_PX;
    }
  }
  return total;
}

/**
 * Builds the appendix-aware height map for a set of nodes. Used by the
 * layout pipeline so the canvas is pre-spaced for *any* node that *might*
 * show an appendix — toggling appendix visibility never restructures the
 * layout, only swaps visibility. This is the "Option D" (pre-reserved)
 * policy: visibility is purely presentational; layout is determined by
 * the data shape.
 *
 * Nodes without appendix entries are absent from the returned map, so
 * ELK keeps them at the default {@link NODE_HEIGHT}. The function is
 * pure: same nodes in, same heights out, independent of toggle state.
 */
export function computeAppendixHeights(
  nodes: ReadonlyArray<{ id: string; data?: unknown }>,
): Map<string, number> {
  const heights = new Map<string, number>();
  for (const node of nodes) {
    const h = estimateAppendixHeight(extractAppendixEntries(node.data));
    if (h > 0) heights.set(node.id, h);
  }
  return heights;
}

/**
 * Pixel offset that the outer status ring + its stroke extend beyond the
 * node border. Keep in sync with `RING_GAP + RING_STROKE` from
 * `status-ring.tsx` (currently 20 + 2 = 22). The renderer leaves a 24 px
 * `m{x,y}-6` gap to clear the ring; the layout pipeline reserves the
 * same so ELK keeps adjacent nodes far enough away that their rings and
 * the appendix don't collide.
 */
export const RING_CLEARANCE_PX = 24;

/**
 * Inputs for {@link computeAppendixBounds}. The caller supplies node-box
 * dimensions so this helper can stay in `components` without depending on
 * `core` for the `NODE_WIDTH` / `NODE_HEIGHT` constants.
 */
export interface AppendixBoundsArgs {
  nodes: ReadonlyArray<{ id: string; data?: unknown }>;
  direction: "horizontal" | "vertical";
  nodeWidth: number;
  nodeHeight: number;
  /**
   * Pixel gap between the node and its side-attached appendix. Defaults
   * to {@link RING_CLEARANCE_PX} — the renderer's `m{x,y}-6` (24 px),
   * chosen to clear the outer status ring (`RING_GAP + RING_STROKE = 22`).
   */
  sideGapPx?: number;
}

export interface AppendixBounds {
  widthOverrides: Map<string, number>;
  heightOverrides: Map<string, number>;
}

/**
 * Pre-reserved bounding-box overhead for the layout pipeline. The
 * appendix renders perpendicular to the edge axis:
 *
 *  - `"horizontal"` → appendix sits **below** the node. Inflate height
 *    by the appendix height; width unchanged.
 *  - `"vertical"`   → appendix sits to the **right** of the node.
 *    Inflate width by `nodeWidth + sideGap` (the appendix block uses
 *    `w-full` so it matches the node width). Also inflate height by
 *    any vertical overhang when the appendix is taller than the node
 *    body — otherwise it overflows the next layer down.
 *
 * Both maps are sparse: nodes without appendix entries are absent so ELK
 * keeps them at the default box size.
 */
export function computeAppendixBounds(args: AppendixBoundsArgs): AppendixBounds {
  const { nodes, direction, nodeWidth, nodeHeight, sideGapPx = RING_CLEARANCE_PX } = args;
  const widthOverrides = new Map<string, number>();
  const heightOverrides = new Map<string, number>();

  for (const node of nodes) {
    const entries = extractAppendixEntries(node.data);
    if (entries.length === 0) continue;
    const appendixHeight = estimateAppendixHeight(entries);

    if (direction === "horizontal") {
      // Appendix below the node: reserve full appendix height + the gap
      // (the gap replaces the upstream `my-1` 4 px with `my-6` 24 px to
      // clear the outer ring on ring-bearing nodes).
      heightOverrides.set(node.id, appendixHeight + sideGapPx);
    } else {
      // Appendix to the right: reserve another node-width worth of space
      // plus the gap.
      widthOverrides.set(node.id, nodeWidth + sideGapPx);
      // Overhang when the appendix is taller than the node body.
      const overhang = appendixHeight - nodeHeight;
      if (overhang > 0) heightOverrides.set(node.id, overhang);
    }
  }

  return { widthOverrides, heightOverrides };
}
