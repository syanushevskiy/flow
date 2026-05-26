import { describe, expect, it, vi } from "vitest";
import { render } from "@testing-library/react";
import { CometSvg } from "../comet-svg";

describe("CometSvg", () => {
  it("renders 2 + tailCount particles tagged for the WAAPI effect", () => {
    const { container } = render(
      <svg>
        <CometSvg path="M 0 0 L 10 0" waveOffset={0} waveSegment={1} waveCycle={2} tailCount={4} />
      </svg>,
    );
    // head + glow + 4 tail = 6 circles, each carrying the data attr
    // the WAAPI effect uses to find them.
    expect(container.querySelectorAll("circle[data-comet-particle]").length).toBe(6);
  });

  it("sets offset-path inline so the compositor can promote the animation", () => {
    const { container } = render(
      <svg>
        <CometSvg path="M 1 2 L 3 4" waveOffset={0} waveSegment={1} waveCycle={1} tailCount={1} />
      </svg>,
    );
    const circle = container.querySelector("circle[data-comet-particle]") as SVGCircleElement;
    // jsdom keeps the style as a CSS text blob (no proper offset-path
    // OM). Assert via the attribute, which is what the browser reads.
    expect(circle.getAttribute("style") ?? "").toMatch(/offset-path: path\("M 1 2 L 3 4"\)/);
  });

  it("kicks off WAAPI animations when Element.animate is available", () => {
    // jsdom doesn't ship WAAPI — stub `.animate` so we can assert
    // CometSvg's effect actually calls it once per particle.
    const animate = vi.fn(() => ({ cancel: vi.fn() }) as unknown as Animation);
    const proto = SVGElement.prototype as unknown as { animate?: typeof animate };
    const restore = proto.animate;
    proto.animate = animate;
    try {
      render(
        <svg>
          <CometSvg
            path="M 0 0 L 10 0"
            waveOffset={0.1}
            waveSegment={0.5}
            waveCycle={2}
            tailCount={3}
          />
        </svg>,
      );
      // head + glow + 3 tail = 5 animations.
      expect(animate).toHaveBeenCalledTimes(5);
    } finally {
      proto.animate = restore;
    }
  });

  it("gracefully no-ops when Element.animate is unavailable (jsdom default)", () => {
    // Just rendering without throwing is the assertion — the guard in
    // the effect should bail before touching `el.animate`.
    expect(() =>
      render(
        <svg>
          <CometSvg
            path="M 0 0 L 10 0"
            waveOffset={0}
            waveSegment={1}
            waveCycle={2}
            tailCount={2}
          />
        </svg>,
      ),
    ).not.toThrow();
  });
});
