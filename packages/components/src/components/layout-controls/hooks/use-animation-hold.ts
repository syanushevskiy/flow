import { usePrefersReducedMotion } from "../../../hooks/use-prefers-reduced-motion";

/**
 * Why the canvas is still although the animation is switched on:
 * `"busy"` — too many nodes are running to animate cheaply;
 * `"reduced-motion"` — the user's system asks for reduced motion.
 */
export type AnimationHold = "busy" | "reduced-motion";

/**
 * What is holding the wave still while the animation switch is on, if
 * anything. Reduced motion comes first: it holds the canvas still
 * whatever else is going on, so it is the reason worth showing.
 *
 * @param paused `true` while a busy canvas has paused the animation
 *   (`ProgressWave.saturated`).
 */
export function useAnimationHold(paused: boolean | undefined): AnimationHold | undefined {
  const reducedMotion = usePrefersReducedMotion();
  if (reducedMotion) return "reduced-motion";
  return paused ? "busy" : undefined;
}
