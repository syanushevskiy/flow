import { describe, expect, it } from "vitest";
import { generateCometSvg } from "../generate-comet-svg";

const basePath = "M 0 0 L 100 0";

describe("generateCometSvg", () => {
  it("emits head + glow + tail particles", () => {
    const svg = generateCometSvg({
      path: basePath,
      waveOffset: 0.2,
      waveSegment: 0.4,
      waveCycle: 2,
    });
    const circleCount = (svg.match(/<circle/g) ?? []).length;
    expect(circleCount).toBe(1 /* head */ + 1 /* glow */ + 16 /* default tail */);
  });

  it("honors a custom tailCount", () => {
    const svg = generateCometSvg({
      path: basePath,
      waveOffset: 0,
      waveSegment: 1,
      waveCycle: 2,
      tailCount: 4,
    });
    const circleCount = (svg.match(/<circle/g) ?? []).length;
    expect(circleCount).toBe(1 + 1 + 4);
  });

  it("uses the provided color", () => {
    const svg = generateCometSvg({
      path: basePath,
      waveOffset: 0,
      waveSegment: 1,
      waveCycle: 2,
      color: "red",
    });
    expect(svg).toContain('fill="red"');
  });

  it("full-cycle branch (isFirst && isLast): emits 0;1 keyTimes", () => {
    const svg = generateCometSvg({
      path: basePath,
      waveOffset: 0,
      waveSegment: 1,
      waveCycle: 2,
    });
    expect(svg).toContain('keyTimes="0;1"');
    expect(svg).toContain('keyPoints="0;1"');
  });

  it("isFirst-only branch: includes 0;end;1 keyTimes", () => {
    const svg = generateCometSvg({
      path: basePath,
      waveOffset: 0,
      waveSegment: 0.25,
      waveCycle: 2,
    });
    expect(svg).toContain('keyTimes="0;0.25;1"');
    expect(svg).toContain('keyPoints="0;1;1"');
  });

  it("isLast-only branch: includes 0;offset;1 keyTimes", () => {
    const svg = generateCometSvg({
      path: basePath,
      waveOffset: 0.75,
      waveSegment: 0.25,
      waveCycle: 2,
    });
    expect(svg).toContain('keyTimes="0;0.75;1"');
    expect(svg).toContain('keyPoints="0;0;1"');
  });

  it("middle branch: includes 0;offset;end;1 keyTimes", () => {
    const svg = generateCometSvg({
      path: basePath,
      waveOffset: 0.25,
      waveSegment: 0.5,
      waveCycle: 2,
    });
    expect(svg).toContain('keyTimes="0;0.25;0.75;1"');
    expect(svg).toContain('keyPoints="0;0;1;1"');
  });

  it("escapes double-quotes in the path", () => {
    const svg = generateCometSvg({
      path: 'M 0 0 L "end"',
      waveOffset: 0,
      waveSegment: 1,
      waveCycle: 1,
    });
    expect(svg).not.toContain('L "end"');
    expect(svg).toContain("&quot;end&quot;");
  });
});
