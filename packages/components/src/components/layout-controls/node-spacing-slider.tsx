import { MIN_NODE_SPACING } from "com.db.tws.xsight.flow.core";
import { Slider } from "../slider";
import { Tooltip, TooltipContent, TooltipTrigger } from "../tooltip";

/** Practical upper bound — laid-out elements would otherwise scroll off-canvas. */
export const MAX_NODE_SPACING = 240;
/** Step the slider snaps to. */
export const NODE_SPACING_STEP = 20;

export interface NodeSpacingSliderProps {
  /** Current node spacing in pixels. Clamped to {@link MIN_NODE_SPACING}. */
  nodeSpacing: number;
  onNodeSpacingChange: (nodeSpacing: number) => void;
  disabled?: boolean;
}

export function NodeSpacingSlider({
  nodeSpacing,
  onNodeSpacingChange,
  disabled,
}: NodeSpacingSliderProps) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <div className="flex items-center gap-1.5 px-1">
          <Slider
            className="w-[80px]"
            aria-label="Node spacing"
            min={MIN_NODE_SPACING}
            max={MAX_NODE_SPACING}
            step={NODE_SPACING_STEP}
            value={[nodeSpacing]}
            disabled={disabled}
            onValueChange={(values) => onNodeSpacingChange(values[0])}
          />
          <span className="text-[10px] tabular-nums text-muted-foreground w-6 text-right">
            {nodeSpacing}
          </span>
        </div>
      </TooltipTrigger>
      <TooltipContent>Node spacing (px)</TooltipContent>
    </Tooltip>
  );
}
