import { beforeEach, describe, expect, it } from "vitest";
import { WAVE_SIZE } from "com.db.tws.xsight.flow.core";
import {
  uiPrefsState,
  setCometAnimation,
  setDarkMode,
  setRingType,
  setShowMinimap,
  setWaveSize,
  togglePanel,
  setShowAppendix,
  toggleShowAppendix,
  toggleNodeAppendix,
  clearNodeAppendixOverride,
  isAppendixEnabledFor,
  resetUiPrefs,
} from "../ui-prefs.store";

beforeEach(() => {
  resetUiPrefs();
});

describe("ui-prefs.store", () => {
  it("defaults to light mode, no ring type, properties panel expanded, appendix off, no per-node overrides", () => {
    expect(uiPrefsState.darkMode).toBe(false);
    expect(uiPrefsState.ringType).toBeNull();
    expect(uiPrefsState.expandedPanels).toEqual(["properties"]);
    expect(uiPrefsState.showAppendix).toBe(false);
    expect(uiPrefsState.nodeAppendixOverrides.size).toBe(0);
  });

  it("hides the minimap until it is asked for", () => {
    expect(uiPrefsState.showMinimap).toBe(false);
    setShowMinimap(true);
    expect(uiPrefsState.showMinimap).toBe(true);
  });

  describe("showAppendix", () => {
    it("setShowAppendix turns it on and off", () => {
      setShowAppendix(true);
      expect(uiPrefsState.showAppendix).toBe(true);
      setShowAppendix(false);
      expect(uiPrefsState.showAppendix).toBe(false);
    });

    it("toggleShowAppendix flips the boolean", () => {
      toggleShowAppendix();
      expect(uiPrefsState.showAppendix).toBe(true);
      toggleShowAppendix();
      expect(uiPrefsState.showAppendix).toBe(false);
    });
  });

  describe("per-node appendix overrides", () => {
    it("isAppendixEnabledFor returns the global value when no override is set", () => {
      expect(isAppendixEnabledFor("n1")).toBe(false);
      setShowAppendix(true);
      expect(isAppendixEnabledFor("n1")).toBe(true);
    });

    it("toggleNodeAppendix flips the resolved value", () => {
      // Global=false → first toggle makes it true.
      toggleNodeAppendix("n1");
      expect(isAppendixEnabledFor("n1")).toBe(true);
      // Second toggle inverts back.
      toggleNodeAppendix("n1");
      expect(isAppendixEnabledFor("n1")).toBe(false);
    });

    it("per-node override beats the global toggle", () => {
      setShowAppendix(true); // global on
      toggleNodeAppendix("n1"); // n1 was true (inherited) → now false
      expect(isAppendixEnabledFor("n1")).toBe(false);
      expect(isAppendixEnabledFor("n2")).toBe(true); // n2 still inherits global
    });

    it("clearNodeAppendixOverride drops the per-node value (falls back to global)", () => {
      toggleNodeAppendix("n1"); // sets override to true (global was false)
      expect(uiPrefsState.nodeAppendixOverrides.has("n1")).toBe(true);
      clearNodeAppendixOverride("n1");
      expect(uiPrefsState.nodeAppendixOverrides.has("n1")).toBe(false);
      expect(isAppendixEnabledFor("n1")).toBe(false); // back to global default
    });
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

  describe("setCometAnimation", () => {
    it("switches the progress wave off and on", () => {
      expect(uiPrefsState.cometAnimation).toBe(true);
      setCometAnimation(false);
      expect(uiPrefsState.cometAnimation).toBe(false);
      setCometAnimation(true);
      expect(uiPrefsState.cometAnimation).toBe(true);
    });
  });

  describe("setWaveSize", () => {
    it("starts at the default size", () => {
      expect(uiPrefsState.waveSize).toBe(WAVE_SIZE.default);
    });

    it("stores a size inside the supported range as given", () => {
      setWaveSize(1.2);
      expect(uiPrefsState.waveSize).toBe(1.2);
    });

    it("clamps a size outside the supported range", () => {
      setWaveSize(10);
      expect(uiPrefsState.waveSize).toBe(WAVE_SIZE.max);
      setWaveSize(0.01);
      expect(uiPrefsState.waveSize).toBe(WAVE_SIZE.min);
    });

    it("falls back to the default for a value that is not a usable number", () => {
      setWaveSize(1.2);
      setWaveSize(Number.NaN);
      expect(uiPrefsState.waveSize).toBe(WAVE_SIZE.default);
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

      setShowAppendix(true);
      toggleNodeAppendix("n1");
      setCometAnimation(false);
      setWaveSize(2);
      setShowMinimap(true);

      resetUiPrefs();

      expect(uiPrefsState.showMinimap).toBe(false);

      expect(uiPrefsState.darkMode).toBe(false);
      expect(uiPrefsState.ringType).toBeNull();
      expect(uiPrefsState.cometAnimation).toBe(true);
      expect(uiPrefsState.waveSize).toBe(WAVE_SIZE.default);
      expect(uiPrefsState.expandedPanels).toEqual(["properties"]);
      expect(uiPrefsState.showAppendix).toBe(false);
      expect(uiPrefsState.nodeAppendixOverrides.size).toBe(0);
    });
  });
});
