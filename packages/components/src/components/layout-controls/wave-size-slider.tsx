import { WAVE_SIZE } from "com.db.tws.xsight.flow.core";
import { OptionSlider } from "./option-slider";

export interface WaveSizeSliderProps {
  /** Current wave size, as a multiple of the designed size (`1`). */
  waveSize: number;
  onWaveSizeChange: (waveSize: number) => void;
  disabled?: boolean;
}

/** `1.2` → `"120%"` — the readout next to the slider. */
const asPercent = (waveSize: number): string => `${Math.round(waveSize * 100)}%`;

/**
 * How big the progress wave is drawn — thinner and shorter to the left,
 * bolder and longer to the right. Purely visual: it never re-runs the
 * layout.
 */
export function WaveSizeSlider({ waveSize, onWaveSizeChange, disabled }: WaveSizeSliderProps) {
  return (
    <OptionSlider
      label="Wave size"
      value={waveSize}
      min={WAVE_SIZE.min}
      max={WAVE_SIZE.max}
      step={WAVE_SIZE.step}
      readout={asPercent(waveSize)}
      onValueChange={onWaveSizeChange}
      disabled={disabled}
      readoutClassName="w-12"
    />
  );
}
