/** What a canvas-navigation keyboard shortcut does. */
export type NavigationAction =
  | "zoomIn"
  | "zoomOut"
  | "zoomToActualSize"
  | "zoomToFit"
  | "zoomToSelection"
  | "toggleMinimap";

/**
 * The shortcuts, as shown next to the zoom menu's items and in tooltips.
 * Unmodified keys, as other canvases use them — `+` / `−` like n8n,
 * `⇧0` / `⇧1` / `⇧2` like Figma, `M` for the minimap like Miro — so
 * Ctrl/⌘ + / − stay the browser's page zoom.
 */
export const NAVIGATION_SHORTCUTS: Record<NavigationAction, string> = {
  zoomIn: "+",
  zoomOut: "−",
  zoomToActualSize: "⇧0",
  zoomToFit: "⇧1",
  zoomToSelection: "⇧2",
  toggleMinimap: "M",
};

/** The subset of a `KeyboardEvent` the shortcuts read. */
export type ShortcutKeyEvent = Pick<
  KeyboardEvent,
  "key" | "code" | "shiftKey" | "ctrlKey" | "metaKey" | "altKey"
>;

/**
 * The navigation action a key press asks for, or `null`. Digits are read
 * from `code` (Shift+1 is `"!"` on a US keyboard, something else
 * elsewhere); `+` and `−` from `key`, with or without Shift (`=` / `_`
 * share their keys). Presses with Ctrl, ⌘ or Alt are never ours.
 */
export function navigationActionFor(e: ShortcutKeyEvent): NavigationAction | null {
  if (e.ctrlKey || e.metaKey || e.altKey) return null;
  if (e.shiftKey) {
    if (e.code === "Digit0") return "zoomToActualSize";
    if (e.code === "Digit1") return "zoomToFit";
    if (e.code === "Digit2") return "zoomToSelection";
  }
  if (e.key === "+" || e.key === "=") return "zoomIn";
  if (e.key === "-" || e.key === "_") return "zoomOut";
  if (!e.shiftKey && (e.key === "m" || e.key === "M")) return "toggleMinimap";
  return null;
}

/**
 * Whether a key press belongs to whatever has focus rather than to the
 * canvas: typing in a field, working a menu or list, or anything marked
 * `nokey` (the Properties form) — React Flow's own opt-out class.
 */
export function isOwnedByFocus(target: EventTarget | null): boolean {
  if (!(target instanceof Element)) return false;
  if (target instanceof HTMLElement && target.isContentEditable) return true;
  return (
    target.closest(
      'input, textarea, select, [contenteditable="true"], [role="menu"], [role="listbox"], [role="combobox"], .nokey',
    ) !== null
  );
}
