import { afterEach, describe, expect, it, vi } from "vitest";
import { act, renderHook } from "@testing-library/react";
import { renderToString } from "react-dom/server";
import { usePrefersReducedMotion } from "../use-prefers-reduced-motion";

/**
 * A stand-in for the browser's `matchMedia` for the reduced-motion query:
 * tests flip the preference with `set(…)` and listeners are told, as the
 * OS setting changing would.
 */
function stubReducedMotion(initial: boolean) {
  const listeners = new Set<() => void>();
  const query = {
    matches: initial,
    addEventListener: vi.fn((_type: string, listener: () => void) => listeners.add(listener)),
    removeEventListener: vi.fn((_type: string, listener: () => void) => listeners.delete(listener)),
  };
  const matchMedia = vi.fn(() => query);
  vi.stubGlobal("matchMedia", matchMedia);
  return {
    matchMedia,
    query,
    listenerCount: () => listeners.size,
    set(matches: boolean) {
      query.matches = matches;
      listeners.forEach((listener) => listener());
    },
  };
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("usePrefersReducedMotion", () => {
  it("is false where the browser has no matchMedia (jsdom, SSR)", () => {
    const { result } = renderHook(() => usePrefersReducedMotion());
    expect(result.current).toBe(false);
  });

  it("asks for the reduced-motion preference", () => {
    const media = stubReducedMotion(false);
    renderHook(() => usePrefersReducedMotion());
    expect(media.matchMedia).toHaveBeenCalledWith("(prefers-reduced-motion: reduce)");
  });

  it("is true for a user who asks for reduced motion", () => {
    stubReducedMotion(true);
    const { result } = renderHook(() => usePrefersReducedMotion());
    expect(result.current).toBe(true);
  });

  it("is false for a user who does not", () => {
    stubReducedMotion(false);
    const { result } = renderHook(() => usePrefersReducedMotion());
    expect(result.current).toBe(false);
  });

  it("follows the preference when it changes while the page is open", () => {
    const media = stubReducedMotion(false);
    const { result } = renderHook(() => usePrefersReducedMotion());

    act(() => media.set(true));
    expect(result.current).toBe(true);

    act(() => media.set(false));
    expect(result.current).toBe(false);
  });

  it("renders as no-preference on the server, where there is no browser to ask", () => {
    stubReducedMotion(true);
    function Probe() {
      return <span>{usePrefersReducedMotion() ? "reduced" : "full"}</span>;
    }
    expect(renderToString(<Probe />)).toContain("full");
  });

  it("stops listening when it unmounts", () => {
    const media = stubReducedMotion(false);
    const { unmount } = renderHook(() => usePrefersReducedMotion());
    expect(media.listenerCount()).toBe(1);

    unmount();

    expect(media.listenerCount()).toBe(0);
  });
});
