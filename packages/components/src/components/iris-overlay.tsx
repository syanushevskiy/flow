import { useEffect, useState } from "react";
import { cn } from "../lib/cn";

/**
 * Phase of the iris animation:
 *  - `"closed"` — invisible (clip-path collapses to a zero-radius circle
 *    at the origin); no pointer capture.
 *  - `"open"` — fully visible (clip-path spans the viewport); captures
 *    pointer events so the user can't double-click during the swap.
 *
 * The component transitions the clip-path's radius between these two
 * states; intermediate frames are interpolated by the browser. There
 * are no explicit "expanding" / "contracting" states — the CSS
 * transition handles them.
 */
export type IrisPhase = "closed" | "open";

export interface IrisOverlayProps {
  /** Whether the iris is open (covering) or closed (revealed). */
  phase: IrisPhase;
  /**
   * Screen-space origin point (`MouseEvent.clientX/Y`) for the
   * expanding circle. When `null` the overlay is rendered closed and
   * positionless — used for the initial mount before any transition.
   */
  origin: { x: number; y: number } | null;
  /** Transition duration in ms (default 400). Applied to both directions. */
  durationMs?: number;
  /**
   * Optional content rendered inside the iris when it's open (e.g. a
   * loading indicator). Faded in once the iris is fully open so it
   * doesn't flash mid-expansion.
   */
  children?: React.ReactNode;
}

/**
 * Full-viewport overlay that "irises" open from a click point and
 * closes back to it — used to mask a flow-document swap (e.g. opening
 * a subflow or returning to the parent) so the rebuild happens behind
 * a covering surface instead of a flash of layout.
 *
 * Renders even when closed (with a zero-radius clip-path) so the open
 * transition has a starting state to interpolate from — CSS won't
 * animate a property whose initial value is the same as the target.
 */
export function IrisOverlay({ phase, origin, durationMs = 400, children }: IrisOverlayProps) {
  const x = origin?.x ?? 0;
  const y = origin?.y ?? 0;
  // `150vmax` guarantees the circle covers the viewport corner farthest
  // from any origin point (worst case ≈ √2 × viewport diagonal).
  const radius = phase === "open" ? "150vmax" : "0px";
  const covering = phase === "open";

  // Defer rendering the inner content until the iris has had a frame
  // to start opening — otherwise the loading text flashes at full
  // opacity through the still-transparent iris.
  const [showContent, setShowContent] = useState(false);
  useEffect(() => {
    if (!covering) {
      setShowContent(false);
      return;
    }
    const id = window.setTimeout(() => setShowContent(true), durationMs / 2);
    return () => window.clearTimeout(id);
  }, [covering, durationMs]);

  return (
    <div
      aria-hidden={!covering}
      className={cn(
        "fixed inset-0 z-50 bg-background",
        covering ? "pointer-events-auto" : "pointer-events-none",
      )}
      style={{
        clipPath: `circle(${radius} at ${x}px ${y}px)`,
        transition: `clip-path ${durationMs}ms ${covering ? "ease-out" : "ease-in"}`,
        willChange: "clip-path",
      }}
    >
      {children && (
        <div
          className={cn(
            "absolute inset-0 flex items-center justify-center transition-opacity",
            showContent ? "opacity-100" : "opacity-0",
          )}
          style={{ transitionDuration: `${durationMs / 2}ms` }}
        >
          {children}
        </div>
      )}
    </div>
  );
}
