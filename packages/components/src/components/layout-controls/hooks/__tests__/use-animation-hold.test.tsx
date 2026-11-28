import { afterEach, describe, expect, it, vi } from "vitest";
import { renderHook } from "@testing-library/react";
import { useAnimationHold } from "../use-animation-hold";

function userPrefersReducedMotion(): void {
  vi.stubGlobal("matchMedia", (query: string) => ({
    matches: query.includes("prefers-reduced-motion"),
    addEventListener: () => {},
    removeEventListener: () => {},
  }));
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("useAnimationHold", () => {
  it("is nothing while the canvas animates normally", () => {
    expect(renderHook(() => useAnimationHold(false)).result.current).toBeUndefined();
    expect(renderHook(() => useAnimationHold(undefined)).result.current).toBeUndefined();
  });

  it("is the busy canvas while it has paused the animation", () => {
    expect(renderHook(() => useAnimationHold(true)).result.current).toBe("busy");
  });

  it("is reduced motion for a user whose system asks for it", () => {
    userPrefersReducedMotion();
    expect(renderHook(() => useAnimationHold(false)).result.current).toBe("reduced-motion");
  });

  it("names reduced motion first when a busy canvas would hold the animation too", () => {
    userPrefersReducedMotion();
    expect(renderHook(() => useAnimationHold(true)).result.current).toBe("reduced-motion");
  });
});
