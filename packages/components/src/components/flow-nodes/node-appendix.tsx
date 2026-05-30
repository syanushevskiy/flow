// Vendored from https://ui.reactflow.dev/registry/node-appendix.json
// Modifications:
//  - relative import (../../lib/cn) instead of @/lib/utils alias
//  - left/right variants pin `top-0` so a side appendix aligns its top edge
//    with the top of the node. The upstream variants only set the
//    horizontal offset, which lets the absolute element fall to the bottom
//    of the parent (it inherits source-order placement). Pinning `top-0`
//    is the standard vertical-stack-side panel pattern and matches what
//    users expect when they read "appendix on the right".
//  - all four variants use the larger `m{x,y}-6` (24 px) gap instead of the
//    upstream `m{x,y}-1` (4 px). 24 px clears the outer status ring
//    footprint (RING_GAP 20 + RING_STROKE 2 = 22 px) so the appendix
//    panel doesn't sit on top of the ring on ring-bearing nodes. The
//    matching ELK reservation lives in `computeAppendixBounds`.
//  - renders an optional connector — a comic-book "thought-bubble" trail
//    of three small dots in the gap, decreasing in size toward the node
//    so the appendix reads as the node's *thought* / metadata callout,
//    not a free-floating panel. See {@link NodeAppendixConnector}.
import type { ComponentProps } from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "../../lib/cn";

const appendixVariants = cva(
  "node-appendix absolute flex flex-col items-center rounded-md border bg-card p-1 text-card-foreground",
  {
    variants: {
      // top / bottom (horizontal layout) match the node width exactly.
      // left / right (vertical layout) size to content between 1× and 3×
      // the node width — `min-w-full` floors at node width, `w-max` grows
      // to the widest row, `max-w-[300%]` caps at 3×. Keep the 300% in
      // sync with `APPENDIX_MAX_WIDTH_MULTIPLIER` in node-appendix.utils.
      position: {
        top: "w-full -translate-y-full -my-6",
        bottom: "w-full top-full my-6",
        left: "min-w-full w-max max-w-[300%] -left-full -mx-6 top-0",
        right: "min-w-full w-max max-w-[300%] left-full mx-6 top-0",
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
  /** When `true` (default), renders the trailing-dots connector in the gap. */
  showConnector?: boolean;
}

/* -----------------------------------------------------------------------
   Connector — thought-bubble trail
   -----------------------------------------------------------------------

   Three filled circles in the 24 px gap between node and appendix. The
   largest sits next to the appendix; each subsequent dot is smaller and
   closer to the node. The visual convention is the comic-book thought
   trail — a sequence of decreasing bubbles indicating "this panel is the
   thought / metadata of this node". Plain SVG: no animation, no extra
   library, no event handlers (aria-hidden, decorative).

   Geometry:
   - Vertical trail (top / bottom positions): 12 px wide × 24 px tall.
     Dots stacked along the y-axis, centred horizontally on the appendix.
     `top` flips the dot order so the largest is closest to the appendix
     in both cases.
   - Horizontal trail (left / right): 24 px × 12 px, dots along x-axis,
     centred vertically on the node's top half (matches `top-0` anchor).

   The SVG is positioned absolutely so it sits in the gap defined by
   `m{x,y}-6` on the appendix container. */

interface ConnectorLayout {
  /** Wrapper class — pins the SVG into the gap on the right side. */
  wrapper: string;
  width: number;
  height: number;
  /** Each dot: cx, cy, radius. Order: nearest-to-appendix first. */
  dots: ReadonlyArray<{ cx: number; cy: number; r: number }>;
}

const CONNECTOR_LAYOUTS: Record<AppendixPosition, ConnectorLayout> = {
  // Appendix above the node → trail goes downward from the appendix's
  // bottom edge into the node above. Largest dot near the appendix.
  top: {
    wrapper: "left-1/2 -translate-x-1/2 -bottom-6",
    width: 12,
    height: 24,
    dots: [
      { cx: 6, cy: 4, r: 2.5 },
      { cx: 6, cy: 12, r: 1.75 },
      { cx: 6, cy: 20, r: 1 },
    ],
  },
  // Appendix below the node → trail upward.
  bottom: {
    wrapper: "left-1/2 -translate-x-1/2 -top-6",
    width: 12,
    height: 24,
    dots: [
      { cx: 6, cy: 20, r: 2.5 },
      { cx: 6, cy: 12, r: 1.75 },
      { cx: 6, cy: 4, r: 1 },
    ],
  },
  // Appendix to the right of the node → trail leftward. Anchored at
  // `top-10` (≈ NODE_HEIGHT/2) — the node body's vertical centre — not the
  // appendix's, so the trail keeps pointing at the node even when the
  // appendix overhangs far below it (appendix shares the node's top edge).
  right: {
    wrapper: "top-10 -translate-y-1/2 -left-6",
    width: 24,
    height: 12,
    dots: [
      { cx: 20, cy: 6, r: 2.5 },
      { cx: 12, cy: 6, r: 1.75 },
      { cx: 4, cy: 6, r: 1 },
    ],
  },
  // Appendix to the left of the node → trail rightward. Same body-centre
  // anchor as `right` (see above).
  left: {
    wrapper: "top-10 -translate-y-1/2 -right-6",
    width: 24,
    height: 12,
    dots: [
      { cx: 4, cy: 6, r: 2.5 },
      { cx: 12, cy: 6, r: 1.75 },
      { cx: 20, cy: 6, r: 1 },
    ],
  },
};

function NodeAppendixConnector({ position }: { position: AppendixPosition }) {
  const layout = CONNECTOR_LAYOUTS[position];
  return (
    <svg
      data-testid="node-appendix-connector"
      data-connector-position={position}
      className={cn("absolute pointer-events-none", layout.wrapper)}
      width={layout.width}
      height={layout.height}
      viewBox={`0 0 ${layout.width} ${layout.height}`}
      aria-hidden="true"
    >
      {layout.dots.map((dot, i) => (
        <circle key={i} cx={dot.cx} cy={dot.cy} r={dot.r} className="fill-muted-foreground/70" />
      ))}
    </svg>
  );
}

export function NodeAppendix({
  children,
  className,
  position,
  showConnector = true,
  ...props
}: NodeAppendixProps) {
  const resolvedPosition: AppendixPosition = position ?? "top";
  return (
    <div className={cn(appendixVariants({ position }), className)} {...props}>
      {showConnector && <NodeAppendixConnector position={resolvedPosition} />}
      {children}
    </div>
  );
}
