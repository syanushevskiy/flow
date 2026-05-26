import { Sparkles, SparklesIcon } from "lucide-react";
import { Button } from "../button";
import { Tooltip, TooltipContent, TooltipTrigger } from "../tooltip";

export interface CometAnimationToggleProps {
  /** Current state — `true` when comet particles are rendered. */
  cometAnimation: boolean;
  /** Called when the user flips the toggle. */
  onCometAnimationChange: (cometAnimation: boolean) => void;
  disabled?: boolean;
}

/**
 * Icon-only toolbar toggle: on/off for the animated comet that travels
 * around running rings and along progress-wave edges. Flipping it off
 * cuts the per-frame animation cost dramatically on large flows (each
 * comet renders 18 particles with WAAPI animations on
 * `offset-distance` + `opacity`).
 *
 * Visual: filled `Sparkles` when on, outlined when off — matches the
 * "magic / no magic" affordance other tools use.
 */
export function CometAnimationToggle({
  cometAnimation,
  onCometAnimationChange,
  disabled,
}: CometAnimationToggleProps) {
  const Icon = cometAnimation ? Sparkles : SparklesIcon;
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Button
          variant={cometAnimation ? "default" : "ghost"}
          size="icon"
          disabled={disabled}
          aria-label={cometAnimation ? "Disable comet animation" : "Enable comet animation"}
          aria-pressed={cometAnimation}
          onClick={() => onCometAnimationChange(!cometAnimation)}
          className="h-8 w-8"
        >
          <Icon className="h-4 w-4" />
        </Button>
      </TooltipTrigger>
      <TooltipContent>
        Comet animation {cometAnimation ? "on" : "off"} (toggle for perf on large flows)
      </TooltipContent>
    </Tooltip>
  );
}
