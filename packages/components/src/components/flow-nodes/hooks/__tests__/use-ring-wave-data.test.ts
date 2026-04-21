import { describe, expect, it } from "vitest";
import { useRingWaveData } from "../use-ring-wave-data";

describe("useRingWaveData", () => {
  it("returns undefined when hasRingWave is false", () => {
    expect(useRingWaveData({ ringWaveOffset: 0.1 }, false)).toBeUndefined();
  });

  it("returns undefined when hasRingWave is omitted", () => {
    expect(useRingWaveData({ ringWaveOffset: 0.1 })).toBeUndefined();
  });

  it("returns undefined when ringWaveOffset is not a number", () => {
    expect(useRingWaveData({}, true)).toBeUndefined();
    expect(useRingWaveData({ ringWaveOffset: "nope" }, true)).toBeUndefined();
  });

  it("assembles offset/segment/cycle when all required fields are numbers", () => {
    const result = useRingWaveData(
      {
        ringWaveOffset: 0.1,
        ringWaveSegment: 0.3,
        ringWaveCycle: 2,
      },
      true,
    );
    expect(result).toEqual({
      offset: 0.1,
      segment: 0.3,
      cycle: 2,
      tailCount: undefined,
    });
  });

  it("passes through optional tailCount", () => {
    const result = useRingWaveData(
      {
        ringWaveOffset: 0,
        ringWaveSegment: 0.25,
        ringWaveCycle: 4,
        ringWaveTailCount: 8,
      },
      true,
    );
    expect(result?.tailCount).toBe(8);
  });
});
