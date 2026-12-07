import { cn } from "../../lib/cn";
import { switchThumbVariants, switchTrackVariants } from "../../lib/styles/view-options";
import type { AnimationHold } from "./hooks/use-animation-hold";

export interface CometAnimationToggleProps {
  /** Current state — `true` when the canvas animates (the wave, marching dashes). */
  cometAnimation: boolean;
  /** Called when the user flips the switch. */
  onCometAnimationChange: (cometAnimation: boolean) => void;
  /**
   * Set while the animation is switched on but held still. The switch
   * then looks paused, and {@link animationHoldNote} says why — a still
   * canvas under a lit switch would look like a bug.
   */
  heldBy?: AnimationHold;
  /** Id of the element that explains the hold (see {@link animationHoldNote}). */
  "aria-describedby"?: string;
  disabled?: boolean;
}

const HOLD_NOTE: Record<AnimationHold, string> = {
  busy: "Paused — too many nodes are running to animate smoothly.",
  "reduced-motion": "Paused — your system asks for reduced motion.",
};

/**
 * Why a switched-on animation is held still, in words for the line under
 * the switch — or `undefined` while it animates (or is switched off).
 */
export const animationHoldNote = (
  cometAnimation: boolean,
  heldBy: AnimationHold | undefined,
): string | undefined => (cometAnimation && heldBy ? HOLD_NOTE[heldBy] : undefined);

/**
 * The on/off switch for the canvas's perpetual animations: the progress
 * wave that circles running rings and travels the path leading to them,
 * and the marching dashes on edges. Switching it off removes the
 * per-frame animation cost entirely on large flows.
 *
 * A `switch` named "Wave animation" — its state is `aria-checked`, its
 * name never changes. While the animation is on but held still (see
 * {@link AnimationHold}) the switch stays checked, dims, and carries
 * `data-animation-paused` with the reason.
 *
 * Named after the wave's first incarnation, a "comet"; the setting it
 * drives is still `FlowConfig.cometAnimation`.
 */
export function CometAnimationToggle({
  cometAnimation,
  onCometAnimationChange,
  heldBy,
  "aria-describedby": describedBy,
  disabled,
}: CometAnimationToggleProps) {
  const held = cometAnimation ? heldBy : undefined;
  return (
    <button
      type="button"
      role="switch"
      aria-label="Wave animation"
      aria-checked={cometAnimation}
      aria-describedby={describedBy}
      data-animation-paused={held}
      disabled={disabled}
      onClick={() => onCometAnimationChange(!cometAnimation)}
      className={cn(switchTrackVariants({ checked: cometAnimation, held: held !== undefined }))}
    >
      <span className={switchThumbVariants({ checked: cometAnimation })} />
    </button>
  );
}
