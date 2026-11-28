import { useSyncExternalStore } from "react";

const QUERY = "(prefers-reduced-motion: reduce)";

/** `matchMedia` is missing in jsdom and during SSR — treat that as "no preference". */
const mediaQuery = (): MediaQueryList | null =>
  typeof window !== "undefined" && typeof window.matchMedia === "function"
    ? window.matchMedia(QUERY)
    : null;

function subscribe(onChange: () => void): () => void {
  const query = mediaQuery();
  query?.addEventListener("change", onChange);
  return () => query?.removeEventListener("change", onChange);
}

const getSnapshot = (): boolean => mediaQuery()?.matches ?? false;
const getServerSnapshot = (): boolean => false;

/**
 * `true` while the user asks the OS for reduced motion (WCAG 2.2 — 2.3.3
 * Animation from Interactions). Live: flipping the OS setting re-renders
 * subscribers, so JS-driven animation can stop without a reload — the
 * `motion-reduce:` Tailwind variant only covers CSS animation.
 */
export function usePrefersReducedMotion(): boolean {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}
