/**
 * Speed of the progress wave's wavefront, in px/s. Shared with the
 * renderer so a running ring that sits on no wave path still circles at
 * the same pace.
 */
export const DEFAULT_WAVE_SPEED = 300;

/**
 * Range of `FlowConfig.waveSize` — how big the progress wave is drawn,
 * as a multiple of its designed size. One definition for the store that
 * holds it, the slider that edits it and the renderer that draws it.
 * (The wire schema accepts any finite number; the editor clamps.)
 *
 * The default sits exactly in the middle of the range on purpose: the
 * slider then rests at its centre and reads 100%, with as much room to
 * shrink the wave as to grow it.
 */
export const WAVE_SIZE = {
  min: 0.5,
  max: 1.5,
  step: 0.1,
  default: 1,
} as const;

/** `size` held inside the {@link WAVE_SIZE} range; anything unusable becomes the default. */
export const clampWaveSize = (size: number): number =>
  Number.isFinite(size)
    ? Math.min(WAVE_SIZE.max, Math.max(WAVE_SIZE.min, size))
    : WAVE_SIZE.default;
