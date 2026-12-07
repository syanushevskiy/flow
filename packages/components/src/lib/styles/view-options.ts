import { cva } from "class-variance-authority";

/**
 * Styles for the canvas's View options menu (`ViewOptionsMenu`) and the
 * labelled controls inside it — segmented choices, on/off switches,
 * sliders — plus the bordered button the canvas's top-right controls
 * share (the View trigger, Search nodes).
 */

/** A bordered canvas button: the View menu trigger, Search nodes. */
export const canvasButtonVariants = cva(
  "inline-flex h-8 items-center gap-2 rounded-md border bg-background px-3 text-sm shadow-sm transition-colors hover:bg-accent hover:text-accent-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
  {
    variants: {
      /** `true` while the menu the button opens is open. */
      active: {
        true: "bg-accent text-accent-foreground",
        false: "text-foreground",
      },
    },
    defaultVariants: { active: false },
  },
);

/**
 * The menu surface, dropped below its trigger and right-aligned with it.
 * Scrolls when the canvas is too short for it (its max height is set
 * inline from the room left in the canvas).
 */
export const viewMenuPanelVariants = cva(
  "absolute right-0 top-full mt-2 w-[24rem] max-w-[calc(100vw-2rem)] overflow-y-auto overscroll-contain rounded-lg border bg-popover p-1.5 text-popover-foreground shadow-lg",
);

/** A section heading inside the menu ("Layout", "Appearance", …). */
export const viewMenuHeadingVariants = cva(
  "px-2 pb-1 pt-2 text-[0.6875rem] font-semibold uppercase tracking-wide text-muted-foreground",
);

/** One setting: its visible label on the left, its control on the right. */
export const viewOptionRowVariants = cva(
  "grid min-h-9 grid-cols-[7rem_minmax(0,1fr)] items-center gap-x-3 rounded-md px-2 py-1",
);

/** A row's explanation under the control (e.g. why the animation is paused). */
export const viewOptionNoteVariants = cva(
  "col-start-2 pt-0.5 text-xs leading-snug text-muted-foreground",
);

/** The track of a segmented choice — a row of mutually exclusive buttons. */
export const segmentedVariants = cva(
  "inline-flex w-full items-center gap-0.5 rounded-md bg-muted p-0.5",
);

/** One option of a segmented choice. */
export const segmentVariants = cva(
  "inline-flex h-7 flex-auto items-center justify-center gap-1.5 whitespace-nowrap rounded-[0.3125rem] px-2 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50",
  {
    variants: {
      selected: {
        true: "bg-background text-foreground shadow-sm",
        false: "text-muted-foreground hover:text-foreground",
      },
    },
    defaultVariants: { selected: false },
  },
);

/** An on/off switch's track. */
export const switchTrackVariants = cva(
  "relative inline-flex h-5 w-9 shrink-0 items-center rounded-full border-2 border-transparent transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:cursor-not-allowed disabled:opacity-50",
  {
    variants: {
      checked: { true: "bg-primary", false: "bg-input" },
      /** On, but held still — the track dims so the switch looks paused. */
      held: { true: "bg-primary/45", false: "" },
    },
    defaultVariants: { checked: false, held: false },
  },
);

/** An on/off switch's thumb. */
export const switchThumbVariants = cva(
  "pointer-events-none block h-4 w-4 rounded-full bg-background shadow-sm ring-0 transition-transform",
  {
    variants: {
      checked: { true: "translate-x-4", false: "translate-x-0" },
    },
    defaultVariants: { checked: false },
  },
);
