import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

/**
 * The clock keeps module-level state (its listeners and the pending
 * frame), so every test loads a fresh copy and drives a fake
 * `requestAnimationFrame` by hand.
 */
let scheduled: Map<number, FrameRequestCallback>;
let lastId: number;

/** Runs every frame callback that was scheduled, as the browser would on one frame. */
function frame(milliseconds: number): void {
  const due = [...scheduled.values()];
  scheduled.clear();
  due.forEach((callback) => callback(milliseconds));
}

const loadClock = () => import("../wave-clock");

beforeEach(() => {
  vi.resetModules();
  scheduled = new Map();
  lastId = 0;
  vi.stubGlobal(
    "requestAnimationFrame",
    vi.fn((callback: FrameRequestCallback) => {
      lastId += 1;
      scheduled.set(lastId, callback);
      return lastId;
    }),
  );
  vi.stubGlobal(
    "cancelAnimationFrame",
    vi.fn((id: number) => {
      scheduled.delete(id);
    }),
  );
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("onWaveFrame", () => {
  it("does not ask for frames while nobody is listening", async () => {
    await loadClock();
    expect(requestAnimationFrame).not.toHaveBeenCalled();
  });

  it("hands every listener the frame time in seconds", async () => {
    const { onWaveFrame } = await loadClock();
    const first = vi.fn();
    const second = vi.fn();
    onWaveFrame(first);
    onWaveFrame(second);

    frame(2500);

    expect(first).toHaveBeenCalledWith(2.5);
    expect(second).toHaveBeenCalledWith(2.5);
  });

  it("runs one frame loop however many listeners there are", async () => {
    const { onWaveFrame } = await loadClock();
    onWaveFrame(vi.fn());
    onWaveFrame(vi.fn());
    onWaveFrame(vi.fn());
    expect(requestAnimationFrame).toHaveBeenCalledTimes(1);

    frame(16);
    expect(requestAnimationFrame).toHaveBeenCalledTimes(2);
    expect(scheduled.size).toBe(1);
  });

  it("keeps calling a listener frame after frame", async () => {
    const { onWaveFrame } = await loadClock();
    const listener = vi.fn();
    onWaveFrame(listener);

    frame(1000);
    frame(2000);
    frame(3000);

    expect(listener.mock.calls.map(([seconds]) => seconds)).toEqual([1, 2, 3]);
  });

  it("stops calling a listener once it has unsubscribed, and keeps the others going", async () => {
    const { onWaveFrame } = await loadClock();
    const gone = vi.fn();
    const stays = vi.fn();
    const unsubscribe = onWaveFrame(gone);
    onWaveFrame(stays);

    unsubscribe();
    frame(1000);

    expect(gone).not.toHaveBeenCalled();
    expect(stays).toHaveBeenCalledWith(1);
    expect(scheduled.size).toBe(1);
  });

  it("stops the frame loop when the last listener unsubscribes", async () => {
    const { onWaveFrame } = await loadClock();
    const unsubscribe = onWaveFrame(vi.fn());

    unsubscribe();

    expect(cancelAnimationFrame).toHaveBeenCalledTimes(1);
    expect(scheduled.size).toBe(0);
  });

  it("does not ask for another frame when the last listener leaves during a frame", async () => {
    const { onWaveFrame } = await loadClock();
    const unsubscribe: { current: () => void } = { current: () => {} };
    unsubscribe.current = onWaveFrame(() => unsubscribe.current());

    frame(1000);

    expect(scheduled.size).toBe(0);
  });

  describe("when a listener throws", () => {
    const failure = new Error("a streak failed to draw");
    const broken = () => {
      throw failure;
    };

    it("still runs the listeners after it, on the same frame and the next", async () => {
      const report = vi.fn();
      vi.stubGlobal("reportError", report);
      const { onWaveFrame } = await loadClock();
      const before = vi.fn();
      const after = vi.fn();
      onWaveFrame(before);
      onWaveFrame(broken);
      onWaveFrame(after);

      frame(1000);
      frame(2000);

      expect(before.mock.calls.map(([seconds]) => seconds)).toEqual([1, 2]);
      expect(after.mock.calls.map(([seconds]) => seconds)).toEqual([1, 2]);
    });

    it("surfaces the error through the browser's error reporting, once per frame", async () => {
      const report = vi.fn();
      vi.stubGlobal("reportError", report);
      const { onWaveFrame } = await loadClock();
      onWaveFrame(broken);

      frame(1000);

      expect(report).toHaveBeenCalledTimes(1);
      expect(report).toHaveBeenCalledWith(failure);
      // The next frame was still asked for.
      expect(scheduled.size).toBe(1);
    });

    it("falls back to the console where the browser has no reportError", async () => {
      vi.stubGlobal("reportError", undefined);
      const logged = vi.spyOn(console, "error").mockImplementation(() => {});
      const { onWaveFrame } = await loadClock();
      onWaveFrame(broken);

      frame(1000);

      expect(logged).toHaveBeenCalledWith(failure);
      logged.mockRestore();
    });
  });

  it("starts the loop again for a listener that subscribes after it stopped", async () => {
    const { onWaveFrame } = await loadClock();
    onWaveFrame(vi.fn())();
    const late = vi.fn();

    onWaveFrame(late);
    frame(4000);

    expect(late).toHaveBeenCalledWith(4);
  });

  it("ignores a second call to the same unsubscribe", async () => {
    const { onWaveFrame } = await loadClock();
    const unsubscribe = onWaveFrame(vi.fn());

    unsubscribe();
    unsubscribe();

    expect(cancelAnimationFrame).toHaveBeenCalledTimes(1);
  });
});
