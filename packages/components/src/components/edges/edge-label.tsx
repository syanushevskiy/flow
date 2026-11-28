import { memo, useCallback } from "react";
import { EdgeLabelRenderer, useReactFlow } from "@xyflow/react";
import { cn } from "../../lib/cn";

interface EdgeLabelProps {
  /** Id of the owning edge — used to select it when the label is clicked. */
  id: string;
  /** Label text. Nothing renders when empty/undefined. */
  label?: string;
  /** Anchor position in flow coordinates (the routed-path midpoint). */
  x: number;
  y: number;
  /**
   * Focus-mode dimming. The pill must dim itself: `EdgeLabelRenderer`
   * portals it out of the SVG, so the owning edge's dimmed `<g>` wrapper
   * never reaches it.
   */
  dimmed?: boolean;
}

/**
 * A text label rendered on an edge, shared by every edge type. Uses React
 * Flow's `EdgeLabelRenderer` (an HTML overlay portalled out of the SVG) so
 * the text is crisp, Tailwind-styleable, screen-reader-visible, and
 * queryable by its text — not a bare `<text>` node inside the path.
 *
 * Renders a muted pill with the canvas surface background, which doubles as
 * a mask so the marching dashes and the progress wave never strike through the text. Always
 * visible (no zoom gate); long text truncates with an ellipsis (the full
 * value stays in `title`/`aria-label` and editable in the Properties panel).
 *
 * The pill is interactive (`pointer-events-auto` + `nopan`): clicking it
 * selects the owning edge (so the Properties panel opens), and the text is
 * user-selectable for copying.
 */
export const EdgeLabel = memo(function EdgeLabel({ id, label, x, y, dimmed }: EdgeLabelProps) {
  const { setEdges, setNodes } = useReactFlow();

  const selectEdge = useCallback(() => {
    // Mirror a normal edge click: select this edge, clear node selection.
    // React Flow fires onSelectionChange, which the editor bridges to the
    // single-selection store that drives the Properties panel.
    setNodes((nodes) =>
      nodes.some((n) => n.selected) ? nodes.map((n) => ({ ...n, selected: false })) : nodes,
    );
    setEdges((edges) => edges.map((e) => ({ ...e, selected: e.id === id })));
  }, [id, setEdges, setNodes]);

  if (!label) return null;

  return (
    <EdgeLabelRenderer>
      <div
        className={cn(
          "nodrag nopan pointer-events-auto absolute max-w-[160px] cursor-pointer select-text truncate rounded-full border bg-background px-2 py-0.5 text-xs text-muted-foreground shadow-sm",
          dimmed && "opacity-25",
        )}
        style={{ transform: `translate(-50%, -50%) translate(${x}px, ${y}px)` }}
        onClick={selectEdge}
        aria-label={label}
        title={label}
        data-testid="edge-label"
        data-dimmed={dimmed || undefined}
      >
        {label}
      </div>
    </EdgeLabelRenderer>
  );
});
