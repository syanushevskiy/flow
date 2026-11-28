import { Slider } from "../slider";
import { Tooltip, TooltipContent, TooltipTrigger } from "../tooltip";
import { cn } from "../../lib/cn";

export interface ToolbarSliderProps {
  /** Accessible name of the slider — what a screen reader announces. */
  label: string;
  /** Tooltip text; the label when omitted. */
  tooltip?: string;
  value: number;
  min: number;
  max: number;
  step: number;
  /** The value as shown next to the slider, e.g. `"120%"`. */
  readout: string;
  /** The value as announced to assistive tech; the readout when omitted. */
  valueText?: string;
  onValueChange: (value: number) => void;
  disabled?: boolean;
  /** Width of the slider track (Tailwind class). */
  trackClassName?: string;
  /** Width of the readout (Tailwind class) — fixed, so the toolbar does not jitter. */
  readoutClassName?: string;
}

/**
 * A compact single-value slider for the layout toolbar: track, numeric
 * readout beside it, tooltip on hover. The readout is decorative for
 * assistive tech — the thumb already announces the same value.
 */
export function ToolbarSlider({
  label,
  tooltip = label,
  value,
  min,
  max,
  step,
  readout,
  valueText = readout,
  onValueChange,
  disabled,
  trackClassName,
  readoutClassName,
}: ToolbarSliderProps) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <div className="flex items-center gap-1.5 px-1">
          <Slider
            className={trackClassName}
            aria-label={label}
            aria-valuetext={valueText}
            min={min}
            max={max}
            step={step}
            value={[value]}
            disabled={disabled}
            onValueChange={(values) => onValueChange(values[0])}
          />
          <span
            aria-hidden="true"
            data-slider-readout
            className={cn(
              "text-[10px] tabular-nums text-muted-foreground text-right",
              readoutClassName,
            )}
          >
            {readout}
          </span>
        </div>
      </TooltipTrigger>
      <TooltipContent>{tooltip}</TooltipContent>
    </Tooltip>
  );
}
