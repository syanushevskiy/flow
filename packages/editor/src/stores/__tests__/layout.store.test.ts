import { beforeEach, describe, expect, it } from "vitest";
import {
  layoutState,
  setDirection,
  setNodeSpacing,
  captureInitialLayout,
  resetLayout,
  resetLayoutStore,
} from "../layout.store";

beforeEach(() => {
  resetLayoutStore();
});

describe("layout.store", () => {
  it("defaults to horizontal + DEFAULT_NODE_SPACING (80)", () => {
    expect(layoutState.direction).toBe("horizontal");
    expect(layoutState.nodeSpacing).toBe(80);
    expect(layoutState.initialDirection).toBe("horizontal");
    expect(layoutState.initialNodeSpacing).toBe(80);
  });

  it("setDirection updates direction", () => {
    setDirection("vertical");
    expect(layoutState.direction).toBe("vertical");
  });

  it("setNodeSpacing updates nodeSpacing", () => {
    setNodeSpacing(160);
    expect(layoutState.nodeSpacing).toBe(160);
  });

  it("captureInitialLayout pins the current values as the revert target", () => {
    setDirection("vertical");
    setNodeSpacing(200);
    captureInitialLayout();
    expect(layoutState.initialDirection).toBe("vertical");
    expect(layoutState.initialNodeSpacing).toBe(200);
  });

  it("resetLayout returns direction + spacing to the captured initial values", () => {
    setDirection("vertical");
    setNodeSpacing(200);
    captureInitialLayout();
    setDirection("horizontal");
    setNodeSpacing(80);
    resetLayout();
    expect(layoutState.direction).toBe("vertical");
    expect(layoutState.nodeSpacing).toBe(200);
  });

  it("resetLayoutStore wipes everything including initial", () => {
    setDirection("vertical");
    setNodeSpacing(240);
    captureInitialLayout();
    resetLayoutStore();
    expect(layoutState.direction).toBe("horizontal");
    expect(layoutState.nodeSpacing).toBe(80);
    expect(layoutState.initialDirection).toBe("horizontal");
    expect(layoutState.initialNodeSpacing).toBe(80);
  });
});
