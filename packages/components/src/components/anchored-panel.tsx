import { forwardRef, useId, type CSSProperties, type HTMLAttributes } from "react";
import { GripVertical, Maximize2, Minimize2, X } from "lucide-react";
import { Button } from "./button";
import { cn } from "../lib/cn";
import { composeRefs } from "../lib/compose-refs";
import type { AnchorAlign, AnchorSide } from "../lib/anchor-placement";
import { usePanelDragResize, type PanelSize } from "../hooks/use-panel-drag-resize";

export interface AnchoredPanelProps extends Omit<HTMLAttributes<HTMLDivElement>, "title"> {
  /** Panel heading — also the dialog's accessible name. */
  title: string;
  /** Secondary line under the heading (e.g. the name of what is being edited). */
  subtitle?: string;
  /** Close (×) click. No close button renders when omitted. */
  onClose?: () => void;
  /** Accessible name of the close button. Default `"Close"`. */
  closeLabel?: string;
  /**
   * Height budget in px while the panel has its content-driven size. The
   * header stays pinned and the children get the rest — give them a
   * scrolling region (and a pinned footer) of their own.
   */
  maxHeight?: number;
  /**
   * The panel can be dragged away from its anchor by its header (a grip in
   * the header takes arrow keys too). Double-clicking the header resets
   * position and size.
   */
  movable?: boolean;
  /** The panel gets a corner resize grip and an expand/collapse toggle. */
  resizable?: boolean;
  /**
   * Side and alignment the anchor placed the panel with — a resize uses
   * them to keep the panel's top-left corner still. Default bottom/center.
   */
  anchorSide?: AnchorSide;
  anchorAlign?: AnchorAlign;
  /**
   * Largest size a resize or the expand toggle can reach (e.g. the canvas
   * size). Also caps the content-driven width, so a wide panel on a narrow
   * canvas shrinks to fit.
   */
  maxSize?: PanelSize;
  /** The size the expand toggle grows the panel to (never past `maxSize` or the canvas). */
  expandedSize?: PanelSize;
}

/** Two short diagonal strokes — the conventional corner-resize affordance. */
function ResizeGripIcon() {
  return (
    <svg viewBox="0 0 12 12" className="h-3 w-3" aria-hidden>
      <path
        d="M11 4 4 11M11 8 8 11"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
    </svg>
  );
}

/**
 * Card shell for a panel that floats next to something on the canvas — a
 * node or an edge (inside a `CanvasAnchor`, a `NodeToolbar` or an `EdgeToolbar`).
 * Same surface as the on-node context preview: a non-modal `dialog` with a
 * pinned header and a flexible body. Optionally {@link AnchoredPanelProps.movable}
 * and {@link AnchoredPanelProps.resizable} (logic in `usePanelDragResize`).
 *
 * `nodrag nopan nowheel nokey` keep canvas gestures out of it: pressing in
 * it never drags or pans, scrolling it never zooms, and typing in it never
 * reaches React Flow's key handlers (Backspace must not delete a node).
 */
export const AnchoredPanel = forwardRef<HTMLDivElement, AnchoredPanelProps>(
  (
    {
      title,
      subtitle,
      onClose,
      closeLabel = "Close",
      maxHeight,
      movable = false,
      resizable = false,
      anchorSide,
      anchorAlign,
      maxSize,
      expandedSize,
      className,
      style,
      children,
      ...props
    },
    ref,
  ) => {
    const titleId = useId();
    const panel = usePanelDragResize({
      side: anchorSide,
      align: anchorAlign,
      maxSize,
      expandedSize,
    });
    const { offset, size } = panel;

    const geometry: CSSProperties = {
      // A user-chosen size replaces the content-driven width/height budget.
      ...(size
        ? { width: size.width, height: size.height }
        : { maxHeight, maxWidth: maxSize?.width }),
      ...(offset.x !== 0 || offset.y !== 0
        ? { transform: `translate(${offset.x}px, ${offset.y}px)` }
        : {}),
    };

    return (
      <div
        ref={composeRefs(ref, panel.panelRef)}
        role="dialog"
        aria-labelledby={titleId}
        data-expanded={resizable ? panel.expanded : undefined}
        data-resized={resizable ? size !== null : undefined}
        className={cn(
          "nodrag nopan nowheel nokey relative flex w-80 flex-col overflow-hidden rounded-md border bg-card text-card-foreground shadow-lg",
          className,
        )}
        style={{ ...geometry, ...style }}
        {...props}
      >
        <div
          data-panel-header
          className={cn(
            "flex shrink-0 items-start gap-2 border-b px-3 py-2",
            movable && "cursor-grab touch-none select-none active:cursor-grabbing",
          )}
          {...(movable ? panel.moveSurfaceProps : {})}
          onDoubleClick={
            movable || resizable
              ? (e) => {
                  if (!(e.target instanceof Element && e.target.closest("button"))) panel.reset();
                }
              : undefined
          }
        >
          {movable && (
            <button
              type="button"
              data-panel-move-handle
              aria-label="Move panel"
              title="Drag to move · arrow keys nudge · double-click the header to reset"
              className="-ml-1 mt-0.5 shrink-0 cursor-grab rounded p-0.5 text-muted-foreground hover:bg-accent hover:text-accent-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring active:cursor-grabbing"
              onKeyDown={panel.onMoveKeyDown}
            >
              <GripVertical className="h-4 w-4" aria-hidden />
            </button>
          )}
          <div className="min-w-0 flex-1">
            <h2 id={titleId} className="text-sm font-semibold leading-tight">
              {title}
            </h2>
            {subtitle && (
              <p className="truncate text-xs text-muted-foreground" title={subtitle}>
                {subtitle}
              </p>
            )}
          </div>
          {resizable && (
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="h-7 w-7 shrink-0"
              aria-label={panel.expanded ? "Collapse panel" : "Expand panel"}
              aria-pressed={panel.expanded}
              onClick={panel.toggleExpanded}
            >
              {panel.expanded ? (
                <Minimize2 className="h-4 w-4" aria-hidden />
              ) : (
                <Maximize2 className="h-4 w-4" aria-hidden />
              )}
            </Button>
          )}
          {onClose && (
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="-mr-1 h-7 w-7 shrink-0"
              aria-label={closeLabel}
              onClick={onClose}
            >
              <X className="h-4 w-4" aria-hidden />
            </Button>
          )}
        </div>
        <div className="flex min-h-0 flex-1 flex-col">{children}</div>
        {resizable && (
          <button
            type="button"
            data-panel-resize-handle
            aria-label="Resize panel"
            title="Drag to resize · arrow keys resize"
            // 12px so it clears the footer's corner button (12px padding).
            className="absolute bottom-0 right-0 z-10 flex h-3 w-3 cursor-nwse-resize touch-none items-end justify-end rounded-sm text-muted-foreground/70 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            {...panel.resizeHandleProps}
          >
            <ResizeGripIcon />
          </button>
        )}
      </div>
    );
  },
);
AnchoredPanel.displayName = "AnchoredPanel";
