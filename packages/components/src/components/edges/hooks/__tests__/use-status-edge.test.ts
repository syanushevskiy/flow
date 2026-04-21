import { describe, expect, it } from "vitest";
import { Position } from "@xyflow/react";
import { useStatusEdge, useWaveCheck } from "../use-status-edge";

describe("useStatusEdge", () => {
  it("returns a bezier edge path string", () => {
    const { edgePath } = useStatusEdge({
      sourceX: 0,
      sourceY: 0,
      sourcePosition: Position.Right,
      targetX: 100,
      targetY: 100,
      targetPosition: Position.Left,
    });
    expect(edgePath.startsWith("M")).toBe(true);
  });
});

describe("useWaveCheck", () => {
  it("returns false when data is undefined", () => {
    expect(useWaveCheck(undefined)).toBe(false);
  });

  it("returns false when any required field is missing", () => {
    expect(useWaveCheck({})).toBe(false);
    expect(useWaveCheck({ waveOffset: 0.1 })).toBe(false);
    expect(useWaveCheck({ waveOffset: 0.1, waveSegment: 0.2 })).toBe(false);
  });

  it("returns false when a field is the wrong type", () => {
    expect(useWaveCheck({ waveOffset: "x", waveSegment: 0.2, waveCycle: 2 })).toBe(false);
  });

  it("returns true when all required numeric fields are present", () => {
    expect(useWaveCheck({ waveOffset: 0.1, waveSegment: 0.25, waveCycle: 2 })).toBe(true);
  });
});
