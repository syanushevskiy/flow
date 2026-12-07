import { Slider } from "../slider";
import { cn } from "../../lib/cn";

export interface OptionSliderProps {
  /** Accessible name of the slider — the setting's visible label. */
  label: string;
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
  /** Width of the readout (Tailwind class) — fixed, so the track does not jitter. */
  readoutClassName?: string;
}

/**
 * A single-value slider for a View options row: the track fills the row,
 * the value is printed beside it. The readout is decorative for assistive
 * tech — the thumb already announces the same value.
 */
export function OptionSlider({
  label,
  value,
  min,
  max,
  step,
  readout,
  valueText = readout,
  onValueChange,
  disabled,
  readoutClassName,
}: OptionSliderProps) {
  return (
    <div className="flex w-full items-center gap-3">
      <Slider
        className="flex-1"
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
          "shrink-0 text-right text-xs tabular-nums text-muted-foreground",
          readoutClassName,
        )}
      >
        {readout}
      </span>
    </div>
  );
}
