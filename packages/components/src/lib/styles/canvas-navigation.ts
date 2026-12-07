import { cva } from "class-variance-authority";

/**
 * Styles for the canvas's navigation group (`CanvasNavigation`): the
 * compact bar of zoom out · zoom level · zoom in · fit · minimap in a
 * bottom corner, and the minimap it opens above itself.
 */

/** The bar's surface. */
export const canvasNavigationVariants = cva(
  "inline-flex h-10 items-center gap-0.5 rounded-lg border bg-background p-1 text-foreground shadow-sm",
);

/** A square icon button in the bar; `pressed` for a toggle that is on (the minimap). */
export const canvasNavButtonVariants = cva(
  "inline-flex h-8 items-center justify-center gap-1.5 rounded-md text-sm transition-colors hover:bg-accent hover:text-accent-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50",
  {
    variants: {
      shape: {
        /** Icon only. */
        icon: "w-8",
        /** Icon and a short word ("Fit"). */
        labelled: "px-2",
        /** The zoom level — fixed width, so the bar does not jitter as it changes. */
        level: "min-w-[4.5rem] px-2 tabular-nums",
      },
      pressed: {
        true: "bg-accent text-accent-foreground",
        false: "",
      },
    },
    defaultVariants: { shape: "icon", pressed: false },
  },
);

/** A thin vertical rule between the bar's groups. */
export const canvasNavDividerVariants = cva("mx-0.5 h-5 w-px shrink-0 bg-border");

/** The minimap's frame. */
export const canvasMinimapVariants = cva("overflow-hidden rounded-lg border shadow-sm");
