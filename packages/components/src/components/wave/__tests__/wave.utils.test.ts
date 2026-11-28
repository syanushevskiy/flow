import { describe, expect, it } from "vitest";
import type { WaveTiming } from "com.db.tws.xsight.flow.api";
import { WAVE_LENGTH_SECONDS } from "../wave.constants";
import { waveSpan } from "../wave.utils";

describe("waveSpan", () => {
  describe("on a line the wave crosses", () => {
    // Enters at 1 s, takes 2 s to cross, comes round every 10 s.
    const crossing: WaveTiming = { start: 1, duration: 2, cycle: 10 };
    const LENGTH = 0.5;

    it("is away before the wavefront enters", () => {
      expect(waveSpan(crossing, 0.99, LENGTH)).toBeNull();
    });

    it("has the wavefront at the start of the line as it enters, its tail still outside", () => {
      expect(waveSpan(crossing, 1, LENGTH)).toEqual({ tail: -0.25, head: 0 });
    });

    it("moves the wavefront along the line at a constant pace", () => {
      expect(waveSpan(crossing, 2, LENGTH)).toEqual({ tail: 0.25, head: 0.5 });
      expect(waveSpan(crossing, 3, LENGTH)).toEqual({ tail: 0.75, head: 1 });
    });

    it("keeps draining the tail after the wavefront has left the line", () => {
      const span = waveSpan(crossing, 3.25, LENGTH)!;
      expect(span.head).toBeGreaterThan(1);
      expect(span.tail).toBeLessThan(1);
    });

    it("is away once the whole swell has drained out", () => {
      expect(waveSpan(crossing, 3.5, LENGTH)).toBeNull();
      expect(waveSpan(crossing, 9, LENGTH)).toBeNull();
    });

    it("comes round again every cycle", () => {
      expect(waveSpan(crossing, 12, LENGTH)).toEqual(waveSpan(crossing, 2, LENGTH));
      expect(waveSpan(crossing, 22, LENGTH)).toEqual(waveSpan(crossing, 2, LENGTH));
    });

    it("is in the right place on a clock that reads less than the wave's start", () => {
      // 8 s before zero is 2 s into a cycle that began at -9 s.
      expect(waveSpan(crossing, -8, LENGTH)).toEqual(waveSpan(crossing, 2, LENGTH));
    });

    it("uses the designed swell length unless told otherwise", () => {
      expect(waveSpan(crossing, 1)).toEqual({ tail: -WAVE_LENGTH_SECONDS / 2, head: 0 });
    });

    it("stays finite on a line with no duration or cycle", () => {
      const span = waveSpan({ start: 0, duration: 0, cycle: 0 }, 0, LENGTH);
      expect(span === null || (Number.isFinite(span.head) && Number.isFinite(span.tail))).toBe(
        true,
      );
    });
  });

  describe("on a ring the wave circles", () => {
    // One lap takes 4 s — a crossing that starts again the moment it
    // ends; the wavefront is at the entry point at 1 s.
    const lap: WaveTiming = { start: 1, duration: 4, cycle: 4 };
    const LENGTH = 1;

    it("is never away", () => {
      for (const at of [0, 0.5, 1, 2.75, 100]) expect(waveSpan(lap, at, LENGTH)).not.toBeNull();
    });

    it("has the wavefront at the entry point at its phase", () => {
      expect(waveSpan(lap, 1, LENGTH)).toEqual({ tail: -0.25, head: 0 });
    });

    it("carries the wavefront round at a constant pace", () => {
      expect(waveSpan(lap, 2, LENGTH)).toEqual({ tail: 0, head: 0.25 });
      expect(waveSpan(lap, 4, LENGTH)).toEqual({ tail: 0.5, head: 0.75 });
    });

    it("is back at the entry point one lap later", () => {
      expect(waveSpan(lap, 5, LENGTH)).toEqual(waveSpan(lap, 1, LENGTH));
    });

    it("stays finite on a ring with no lap time", () => {
      const span = waveSpan({ start: 0, duration: 0, cycle: 0 }, 3, LENGTH)!;
      expect(Number.isFinite(span.head)).toBe(true);
      expect(Number.isFinite(span.tail)).toBe(true);
    });
  });
});
