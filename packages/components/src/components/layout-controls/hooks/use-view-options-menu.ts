import {
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
} from "react";

/** Clearance kept between the open menu and the bottom of the canvas, in px. */
const CANVAS_MARGIN = 8;
/** The menu never gets less room than this, in px — below it, it scrolls. */
const MIN_MENU_HEIGHT = 160;

/**
 * Open / close behaviour of the View options menu — a non-modal popover
 * of settings under its trigger button:
 *
 * - The trigger toggles it.
 * - Opening moves focus onto the menu, so a keyboard user lands in it and
 *   a screen reader announces "View options, dialog"; Tab walks its
 *   controls.
 * - Escape closes it and hands focus back to the trigger. The Escape is
 *   consumed (`preventDefault`), so the Properties form — which closes on
 *   an Escape nobody else took — stays open underneath.
 * - A press anywhere outside the trigger and menu closes it without
 *   moving focus. The menu stays open while settings are changed in it:
 *   people usually adjust several in a row.
 * - It never runs past the bottom of the canvas (which clips it): when
 *   the canvas is short, the menu gets the room there is and scrolls.
 */
export function useViewOptionsMenu() {
  const [open, setOpen] = useState(false);
  const [maxHeight, setMaxHeight] = useState<number | undefined>(undefined);
  const rootRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const panelId = useId();

  const toggle = useCallback(() => setOpen((wasOpen) => !wasOpen), []);

  // Before paint, so a too-tall menu never flashes past the canvas edge.
  useLayoutEffect(() => {
    const panel = panelRef.current;
    if (!open || !panel) return;
    const canvas = panel.closest(".react-flow")?.getBoundingClientRect();
    if (!canvas || canvas.height <= 0) return;
    const room = canvas.bottom - panel.getBoundingClientRect().top - CANVAS_MARGIN;
    setMaxHeight(Math.max(MIN_MENU_HEIGHT, Math.floor(room)));
  }, [open]);

  useEffect(() => {
    if (!open) return;
    panelRef.current?.focus({ preventScroll: true });
    const onPointerDown = (e: PointerEvent) => {
      if (e.target instanceof Node && rootRef.current?.contains(e.target)) return;
      setOpen(false);
    };
    document.addEventListener("pointerdown", onPointerDown, true);
    return () => document.removeEventListener("pointerdown", onPointerDown, true);
  }, [open]);

  const onKeyDown = useCallback(
    (e: KeyboardEvent<HTMLElement>) => {
      if (e.key !== "Escape" || !open) return;
      e.preventDefault();
      setOpen(false);
      triggerRef.current?.focus();
    },
    [open],
  );

  const panelStyle: CSSProperties | undefined = maxHeight === undefined ? undefined : { maxHeight };

  return { open, toggle, onKeyDown, rootRef, triggerRef, panelRef, panelId, panelStyle };
}
