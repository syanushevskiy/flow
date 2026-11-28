import { useEffect, useRef, useState } from "react";
import type { NodeExecution } from "com.db.tws.xsight.flow.api";
import type { RingStatus, RingType } from "../status-ring";
import { asRingStatus, executionRingStatus } from "../node-ring.utils";

export interface UseExecutionOverlayOptions {
  /** The node's execution slice off the render bag (absent = no overlay). */
  execution: NodeExecution | undefined;
  /** Explicit ring props — they outrank the execution-derived ring. */
  ringStatus?: RingStatus;
  ringType?: RingType;
}

/**
 * Presentation logic for a node's execution-context overlay: the pinned
 * preview's open state (with Escape / click-away dismissal and focus
 * restoration), and the ring/status-label derivation that merges the
 * execution snapshot with the node's explicit ring props.
 *
 * The execution-derived ring is forced `"inset"` — an outer ring inflates
 * the ELK bbox (`computeRingBounds`, keyed on node type at layout time) and
 * the overlay must never change geometry: pure paint.
 */
export function useExecutionOverlay({
  execution,
  ringStatus,
  ringType,
}: UseExecutionOverlayOptions) {
  /** The chip both toggles the preview and receives focus back on Escape. */
  const chipRef = useRef<HTMLButtonElement>(null);
  const [previewOpen, setPreviewOpen] = useState(false);

  // Close the pinned preview on Escape or a click anywhere outside the
  // chip/preview (both are tagged `data-context-ui`; the preview lives in
  // a NodeToolbar portal, so a ref-containment check would miss it).
  useEffect(() => {
    if (!previewOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setPreviewOpen(false);
      // Focus restoration (WCAG): Escape may fire while focus sits on a
      // preview row; unmounting the portal would drop focus to <body>.
      chipRef.current?.focus();
    };
    const onPointerDown = (e: PointerEvent) => {
      const target = e.target as Element | null;
      if (!target?.closest("[data-context-ui]")) setPreviewOpen(false);
    };
    document.addEventListener("keydown", onKeyDown);
    document.addEventListener("pointerdown", onPointerDown, true);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.removeEventListener("pointerdown", onPointerDown, true);
    };
  }, [previewOpen]);

  const counts = execution?.counts;
  // Ring derived from the execution overlay: the focused context's single
  // status, else worst-of the aggregate counts. Shared with the progress
  // wave (`resolveNodeRing`), which must anchor on the same rings.
  const executionRing = executionRingStatus(execution);

  return {
    chipRef,
    previewOpen,
    togglePreview: () => setPreviewOpen((open) => !open),
    closePreview: () => setPreviewOpen(false),
    /** Non-empty aggregate counts, or `null` (no chip renders). */
    contextCounts: counts && counts.length > 0 ? counts : null,
    effectiveRingStatus: ringStatus ?? executionRing ?? undefined,
    effectiveRingType: !ringStatus && executionRing ? ("inset" as RingType) : ringType,
    /**
     * Focused mode with a non-canonical status (e.g. `"skipped"`): no ring,
     * but the human label still shows in the status-tag slot.
     */
    executionStatusLabel:
      execution?.status && !asRingStatus(execution.status) ? execution.status : undefined,
  };
}
