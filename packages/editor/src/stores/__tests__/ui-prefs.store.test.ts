import { beforeEach, describe, expect, it } from "vitest";
import {
  uiPrefsState,
  setDarkMode,
  setRingType,
  togglePanel,
  resetUiPrefs,
} from "../ui-prefs.store";

beforeEach(() => {
  resetUiPrefs();
});

describe("ui-prefs.store", () => {
  it("defaults to light mode, no ring type, properties panel expanded", () => {
    expect(uiPrefsState.darkMode).toBe(false);
    expect(uiPrefsState.ringType).toBeNull();
    expect(uiPrefsState.expandedPanels).toEqual(["properties"]);
  });

  describe("setDarkMode", () => {
    it("sets dark mode on", () => {
      setDarkMode(true);
      expect(uiPrefsState.darkMode).toBe(true);
    });

    it("sets dark mode off", () => {
      setDarkMode(true);
      setDarkMode(false);
      expect(uiPrefsState.darkMode).toBe(false);
    });
  });

  describe("setRingType", () => {
    it("sets a ring type", () => {
      setRingType("inset");
      expect(uiPrefsState.ringType).toBe("inset");
    });

    it("accepts null to clear ring type", () => {
      setRingType("inset");
      setRingType(null);
      expect(uiPrefsState.ringType).toBeNull();
    });
  });

  describe("togglePanel", () => {
    it("collapses an expanded panel", () => {
      togglePanel("properties");
      expect(uiPrefsState.expandedPanels).toEqual([]);
    });

    it("expands a collapsed panel", () => {
      togglePanel("properties");
      togglePanel("properties");
      expect(uiPrefsState.expandedPanels).toEqual(["properties"]);
    });

    it("adds a new panel without removing existing ones", () => {
      togglePanel("layers");
      expect(uiPrefsState.expandedPanels).toEqual(["properties", "layers"]);
    });

    it("toggles only the matching panel among many", () => {
      togglePanel("layers");
      togglePanel("history");
      togglePanel("layers");
      expect(uiPrefsState.expandedPanels).toEqual(["properties", "history"]);
    });
  });

  describe("resetUiPrefs", () => {
    it("restores defaults", () => {
      setDarkMode(true);
      setRingType("inset");
      togglePanel("properties");
      togglePanel("layers");

      resetUiPrefs();

      expect(uiPrefsState.darkMode).toBe(false);
      expect(uiPrefsState.ringType).toBeNull();
      expect(uiPrefsState.expandedPanels).toEqual(["properties"]);
    });
  });
});
