import { afterEach, describe, expect, it, vi } from "vitest";
import { renderHook } from "@testing-library/react";
import type { ReactNode } from "react";
import { FlowRenderPrefsProvider, type FlowRenderPrefs } from "../../../flow-render-prefs-context";
import { useCanvasAnimated, useWaveEnabled } from "../use-wave-enabled";

/** A canvas with the given render prefs. */
const canvas =
  (prefs: FlowRenderPrefs) =>
  ({ children }: { children: ReactNode }) => (
    <FlowRenderPrefsProvider prefs={prefs}>{children}</FlowRenderPrefsProvider>
  );

const ON: FlowRenderPrefs = { cometAnimation: true };
const OFF: FlowRenderPrefs = { cometAnimation: false };
/** Switched on, but too many nodes are running to animate. */
const PAUSED: FlowRenderPrefs = { cometAnimation: true, animationPaused: true };

function userPrefersReducedMotion(): void {
  vi.stubGlobal("matchMedia", () => ({
    matches: true,
    addEventListener: () => {},
    removeEventListener: () => {},
  }));
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("useCanvasAnimated", () => {
  it("is on by default — outside any canvas provider", () => {
    expect(renderHook(() => useCanvasAnimated()).result.current).toBe(true);
  });

  it("is on while the animation switch is on", () => {
    const { result } = renderHook(() => useCanvasAnimated(), { wrapper: canvas(ON) });
    expect(result.current).toBe(true);
  });

  it("is off while the animation switch is off", () => {
    const { result } = renderHook(() => useCanvasAnimated(), { wrapper: canvas(OFF) });
    expect(result.current).toBe(false);
  });

  it("is off while the animation is paused on a busy canvas, even with the switch on", () => {
    const { result } = renderHook(() => useCanvasAnimated(), { wrapper: canvas(PAUSED) });
    expect(result.current).toBe(false);
  });

  it("leaves reduced motion to CSS — it does not switch off for it", () => {
    userPrefersReducedMotion();
    const { result } = renderHook(() => useCanvasAnimated(), { wrapper: canvas(ON) });
    expect(result.current).toBe(true);
  });
});

describe("useWaveEnabled", () => {
  it("is on by default — outside any canvas provider", () => {
    const { result } = renderHook(() => useWaveEnabled());
    expect(result.current).toBe(true);
  });

  it("is on while the canvas animation is on", () => {
    const { result } = renderHook(() => useWaveEnabled(), { wrapper: canvas(ON) });
    expect(result.current).toBe(true);
  });

  it("is off while the canvas animation is switched off", () => {
    const { result } = renderHook(() => useWaveEnabled(), { wrapper: canvas(OFF) });
    expect(result.current).toBe(false);
  });

  it("is off while the animation is paused on a busy canvas", () => {
    const { result } = renderHook(() => useWaveEnabled(), { wrapper: canvas(PAUSED) });
    expect(result.current).toBe(false);
  });

  it("is off for a user who asks for reduced motion, even with the animation on", () => {
    userPrefersReducedMotion();
    const { result } = renderHook(() => useWaveEnabled(), { wrapper: canvas(ON) });
    expect(result.current).toBe(false);
  });
});
