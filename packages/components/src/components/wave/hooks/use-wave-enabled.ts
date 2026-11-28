import { useFlowRenderPrefs } from "../../flow-render-prefs-context";
import { usePrefersReducedMotion } from "../../../hooks/use-prefers-reduced-motion";

/**
 * Whether the canvas runs its *perpetual* animations — the progress wave
 * and the marching dashes on edges. `false` when the user switched
 * animation off (toolbar toggle / `FlowConfig.cometAnimation`) or while
 * it is paused because too many nodes are running to animate cheaply
 * (`FlowRenderPrefs.animationPaused`).
 *
 * One-shot status effects (a ring fading in, the flash of a failure) are
 * *not* governed by this: they cost next to nothing and matter most on a
 * busy run, so they follow the user's switch alone.
 *
 * Reduced motion is deliberately not part of this either: CSS animations
 * handle it themselves with `motion-reduce:` variants. JS-driven
 * animation asks through {@link useWaveEnabled}.
 */
export function useCanvasAnimated(): boolean {
  const { cometAnimation, animationPaused = false } = useFlowRenderPrefs();
  return cometAnimation && !animationPaused;
}

/**
 * Whether the progress wave may be drawn: the canvas is animating and the
 * user has not asked the OS for reduced motion. When `false` nothing of
 * the wave is rendered — rings and edges keep their static colours.
 */
export function useWaveEnabled(): boolean {
  const animated = useCanvasAnimated();
  const reducedMotion = usePrefersReducedMotion();
  return animated && !reducedMotion;
}
