import { ArrowRight, ArrowDown } from "lucide-react";
import type { LayoutDirection } from "com.db.tws.xsight.flow.core";
import { Button } from "../button";
import { Tooltip, TooltipContent, TooltipTrigger } from "../tooltip";

const DIRECTIONS: ReadonlyArray<{
  value: LayoutDirection;
  label: string;
  Icon: typeof ArrowRight;
}> = [
  { value: "horizontal", label: "Horizontal", Icon: ArrowRight },
  { value: "vertical", label: "Vertical", Icon: ArrowDown },
];

export interface DirectionToggleProps {
  direction: LayoutDirection;
  onDirectionChange: (direction: LayoutDirection) => void;
  disabled?: boolean;
}

/**
 * Icon-only toggle. The aria-label (`"Horizontal layout"` /
 * `"Vertical layout"`) is what e2e selectors target and what screen
 * readers announce, so dropping the visible text label is purely a
 * width optimisation — keeps the LayoutControls panel from overlapping
 * canvas content in small viewports.
 */
export function DirectionToggle({ direction, onDirectionChange, disabled }: DirectionToggleProps) {
  return (
    <div className="flex gap-1">
      {DIRECTIONS.map(({ value, label, Icon }) => (
        <Tooltip key={value}>
          <TooltipTrigger asChild>
            <Button
              variant={direction === value ? "default" : "ghost"}
              size="icon"
              disabled={disabled}
              aria-label={`${label} layout`}
              aria-pressed={direction === value}
              onClick={() => onDirectionChange(value)}
              className="h-8 w-8"
            >
              <Icon className="h-4 w-4" />
            </Button>
          </TooltipTrigger>
          <TooltipContent>{label} layout</TooltipContent>
        </Tooltip>
      ))}
    </div>
  );
}
