import { describe, expect, it, vi } from "vitest";
import { render } from "@testing-library/react";
import { Slider } from "../slider";

describe("Slider", () => {
  it("renders horizontal by default", () => {
    const { container } = render(<Slider defaultValue={[50]} min={0} max={100} />);
    const root = container.querySelector('[role="slider"]');
    expect(root).toBeInTheDocument();
    expect(container.firstElementChild?.className).toContain("w-full");
  });

  it("renders vertical orientation", () => {
    const { container } = render(
      <Slider orientation="vertical" defaultValue={[50]} min={0} max={100} />,
    );
    const root = container.firstElementChild;
    expect(root?.className).toContain("flex-col");
    expect(root?.className).toContain("h-full");
  });

  it("merges consumer className with base", () => {
    const { container } = render(<Slider className="my-slider" defaultValue={[0]} />);
    expect(container.firstElementChild?.className).toContain("my-slider");
  });

  it("accepts controlled value updates without throwing", () => {
    const onValueChange = vi.fn();
    const { rerender } = render(
      <Slider value={[0]} min={0} max={100} onValueChange={onValueChange} />,
    );
    rerender(<Slider value={[50]} min={0} max={100} onValueChange={onValueChange} />);
    rerender(<Slider value={[100]} min={0} max={100} onValueChange={onValueChange} />);
    // No error = pass; Radix only fires onValueChange on user interaction.
  });

  it("renders disabled state", () => {
    const { container } = render(<Slider defaultValue={[10]} disabled />);
    expect(container.querySelector("[data-disabled]")).toBeInTheDocument();
  });

  it("renders with min/max bounds", () => {
    const { container } = render(<Slider defaultValue={[5]} min={0} max={10} step={1} />);
    const slider = container.querySelector('[role="slider"]');
    expect(slider).toHaveAttribute("aria-valuemin", "0");
    expect(slider).toHaveAttribute("aria-valuemax", "10");
  });
});
