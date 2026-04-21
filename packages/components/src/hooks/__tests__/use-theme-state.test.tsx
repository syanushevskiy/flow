import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { act, renderHook } from "@testing-library/react";
import { useThemeState } from "../use-theme-state";

describe("useThemeState", () => {
  beforeEach(() => {
    localStorage.clear();
    document.documentElement.classList.remove("light", "dark");
  });

  afterEach(() => {
    localStorage.clear();
    document.documentElement.classList.remove("light", "dark");
  });

  it("uses the default theme on first mount when nothing is stored", () => {
    const { result } = renderHook(() => useThemeState("light"));
    expect(result.current.theme).toBe("light");
    expect(document.documentElement.classList.contains("light")).toBe(true);
  });

  it("prefers a value stored in localStorage over the default", () => {
    localStorage.setItem("flow-theme", "dark");
    const { result } = renderHook(() => useThemeState("light"));
    expect(result.current.theme).toBe("dark");
    expect(document.documentElement.classList.contains("dark")).toBe(true);
  });

  it("setTheme updates state, localStorage, and the html class", () => {
    const { result } = renderHook(() => useThemeState("light"));
    act(() => result.current.setTheme("dark"));
    expect(result.current.theme).toBe("dark");
    expect(localStorage.getItem("flow-theme")).toBe("dark");
    expect(document.documentElement.classList.contains("dark")).toBe(true);
    expect(document.documentElement.classList.contains("light")).toBe(false);
  });
});
