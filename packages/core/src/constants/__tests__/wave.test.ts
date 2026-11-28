import { describe, expect, it } from "vitest";
import { clampWaveSize, WAVE_SIZE } from "../wave";

describe("WAVE_SIZE", () => {
  /** How many steps `value` is from the bottom of the range. */
  const stepsTo = (value: number): number => (value - WAVE_SIZE.min) / WAVE_SIZE.step;

  it("has its default exactly in the middle of the range — the slider rests at its centre", () => {
    expect(WAVE_SIZE.default).toBeCloseTo((WAVE_SIZE.min + WAVE_SIZE.max) / 2, 9);
  });

  it("calls the designed size 100%", () => {
    expect(WAVE_SIZE.default).toBe(1);
  });

  it("puts the default and both ends of the range on a step", () => {
    for (const value of [WAVE_SIZE.default, WAVE_SIZE.max]) {
      expect(Math.abs(stepsTo(value) - Math.round(stepsTo(value)))).toBeLessThan(1e-9);
    }
  });
});

describe("clampWaveSize", () => {
  it("keeps a size that is inside the range", () => {
    expect(clampWaveSize(1.25)).toBe(1.25);
    expect(clampWaveSize(WAVE_SIZE.min)).toBe(WAVE_SIZE.min);
    expect(clampWaveSize(WAVE_SIZE.max)).toBe(WAVE_SIZE.max);
  });

  it("pulls a size that is too small or too big back to the nearest bound", () => {
    expect(clampWaveSize(0)).toBe(WAVE_SIZE.min);
    expect(clampWaveSize(-3)).toBe(WAVE_SIZE.min);
    expect(clampWaveSize(40)).toBe(WAVE_SIZE.max);
  });

  it.each([Number.NaN, Number.POSITIVE_INFINITY, Number.NEGATIVE_INFINITY])(
    "falls back to the default for %s",
    (unusable) => {
      expect(clampWaveSize(unusable)).toBe(WAVE_SIZE.default);
    },
  );
});
