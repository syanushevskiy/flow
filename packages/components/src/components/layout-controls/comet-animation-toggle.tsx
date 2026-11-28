import { Pause, Sparkles } from "lucide-react";
import { Button } from "../button";
import { Tooltip, TooltipContent, TooltipTrigger } from "../tooltip";
import type { AnimationHold } from "./hooks/use-animation-hold";

export interface CometAnimationToggleProps {
  /** Current state — `true` when the canvas animates (the wave, marching dashes). */
  cometAnimation: boolean;
  /** Called when the user flips the toggle. */
  onCometAnimationChange: (cometAnimation: boolean) => void;
  /**
   * Set while the animation is switched on but held still. The toggle
   * then looks paused and says why — a still canvas under a lit toggle
   * would look like a bug.
   */
  heldBy?: AnimationHold;
  disabled?: boolean;
}

const HOLD_TOOLTIP: Record<AnimationHold, string> = {
  busy: "Wave animation paused — too many nodes are running to animate smoothly",
  "reduced-motion": "Wave animation paused — your system asks for reduced motion",
};

const tooltipFor = (cometAnimation: boolean, heldBy: AnimationHold | undefined): string => {
  if (!cometAnimation) return "Wave animation off";
  return heldBy ? HOLD_TOOLTIP[heldBy] : "Wave animation on (turn off for speed on large flows)";
};

/** How the button looks: lit when animating, muted when paused, bare when off. */
const variantFor = (cometAnimation: boolean, heldBy: AnimationHold | undefined) => {
  if (!cometAnimation) return "ghost" as const;
  return heldBy ? ("secondary" as const) : ("default" as const);
};

/**
 * Icon-only toolbar toggle for the canvas's perpetual animations: the
 * progress wave that circles running rings and travels the path leading
 * to them, and the marching dashes on edges. Flipping it off removes the
 * per-frame animation cost entirely on large flows.
 *
 * Named after the wave's first incarnation, a "comet"; the setting it
 * drives is still `FlowConfig.cometAnimation`.
 *
 * Three looks: lit `Sparkles` when animating, a muted `Pause` when the
 * animation is on but held still (see {@link AnimationHold}), bare
 * `Sparkles` when off.
 */
export function CometAnimationToggle({
  cometAnimation,
  onCometAnimationChange,
  heldBy,
  disabled,
}: CometAnimationToggleProps) {
  const held = cometAnimation ? heldBy : undefined;
  const Icon = held ? Pause : Sparkles;
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Button
          variant={variantFor(cometAnimation, held)}
          size="icon"
          disabled={disabled}
          aria-label={cometAnimation ? "Disable wave animation" : "Enable wave animation"}
          aria-pressed={cometAnimation}
          data-animation-paused={held}
          onClick={() => onCometAnimationChange(!cometAnimation)}
          className="h-8 w-8"
        >
          <Icon className="h-4 w-4" />
        </Button>
      </TooltipTrigger>
      <TooltipContent>{tooltipFor(cometAnimation, held)}</TooltipContent>
    </Tooltip>
  );
}
