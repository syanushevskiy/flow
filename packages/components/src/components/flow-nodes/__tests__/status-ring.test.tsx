import { describe, expect, it } from "vitest";
import { render } from "@testing-library/react";
import { StatusRing } from "../status-ring";

describe("StatusRing", () => {
  it("renders an SVG with a base rectangle (outer variant, default)", () => {
    const { container } = render(<StatusRing status="success" height={100} />);
    const svg = container.querySelector("svg");
    expect(svg).toBeInTheDocument();
    expect(container.querySelector("rect")).toBeInTheDocument();
  });

  it("renders both outer and inset variants", () => {
    const { container: outer } = render(<StatusRing status="success" height={100} />);
    const { container: inset } = render(
      <StatusRing status="success" height={100} variant="inset" />,
    );
    expect(outer.querySelector("svg")).toBeInTheDocument();
    expect(inset.querySelector("svg")).toBeInTheDocument();
  });

  it.each(["success", "running", "failed"] as const)("renders for %s status", (status) => {
    const { container } = render(<StatusRing status={status} height={100} />);
    expect(container.querySelector("rect")).toBeInTheDocument();
  });

  it("adds a wave overlay rect for running status", () => {
    const { container } = render(<StatusRing status="running" height={100} />);
    const rects = container.querySelectorAll("rect");
    expect(rects.length).toBeGreaterThanOrEqual(2);
  });

  it("emits comet circles when ringWave is provided", () => {
    const { container } = render(
      <StatusRing
        status="running"
        height={100}
        ringWave={{ offset: 0.1, segment: 0.3, cycle: 2, tailCount: 4 }}
      />,
    );
    expect(container.querySelectorAll("circle").length).toBeGreaterThan(0);
  });

  it("emits comet when variant=inset + ringWave (covers inset path branch)", () => {
    const { container } = render(
      <StatusRing
        status="success"
        height={100}
        variant="inset"
        ringWave={{ offset: 0.2, segment: 0.4, cycle: 3 }}
      />,
    );
    expect(container.querySelectorAll("circle").length).toBeGreaterThan(0);
  });
});
