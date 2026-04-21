import { beforeEach, describe, expect, it } from "vitest";
import {
  toolState,
  setTool,
  setMode,
  setPreviousMode,
  setToolbarConfig,
  resetTool,
} from "../tool.store";

beforeEach(() => {
  resetTool();
});

describe("tool.store", () => {
  it("has sane defaults", () => {
    expect(toolState.tool).toBe("select");
    expect(toolState.mode).toBe("read");
    expect(toolState.previousMode).toBeNull();
    expect(toolState.toolbarConfig).toEqual({});
  });

  describe("setTool", () => {
    it.each(["select", "pan", "connect"] as const)("switches to %s", (t) => {
      setTool(t);
      expect(toolState.tool).toBe(t);
    });
  });

  describe("setMode", () => {
    it("sets the mode", () => {
      setMode("edit");
      expect(toolState.mode).toBe("edit");
    });

    it("clears previousMode on explicit mode change", () => {
      toolState.previousMode = "read";
      setMode("submit");
      expect(toolState.previousMode).toBeNull();
    });
  });

  describe("setPreviousMode", () => {
    it("sets a non-null previousMode", () => {
      setPreviousMode("read");
      expect(toolState.previousMode).toBe("read");
    });

    it("accepts null to clear previousMode", () => {
      setPreviousMode("edit");
      setPreviousMode(null);
      expect(toolState.previousMode).toBeNull();
    });
  });

  describe("setToolbarConfig", () => {
    it("replaces the toolbar config object", () => {
      setToolbarConfig({ hideUndo: true });
      expect(toolState.toolbarConfig).toEqual({ hideUndo: true });
    });

    it("overwrites prior config entirely", () => {
      setToolbarConfig({ hideUndo: true });
      setToolbarConfig({ hideRedo: true });
      expect(toolState.toolbarConfig).toEqual({ hideRedo: true });
    });
  });

  describe("resetTool", () => {
    it("restores all fields to defaults", () => {
      setTool("pan");
      setMode("edit");
      setPreviousMode("read");
      setToolbarConfig({ hideUndo: true });

      resetTool();

      expect(toolState.tool).toBe("select");
      expect(toolState.mode).toBe("read");
      expect(toolState.previousMode).toBeNull();
      expect(toolState.toolbarConfig).toEqual({});
    });
  });
});
