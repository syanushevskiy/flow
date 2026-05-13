import { describe, expect, it } from "vitest";
import { render } from "@testing-library/react";
import { NodeAppendix } from "../node-appendix";
import { APPENDIX_POSITION_FOR_ORIENTATION, resolveAppendixPosition } from "../appendix-context";

describe("NodeAppendix", () => {
  it.each(["top", "bottom", "left", "right"] as const)("renders %s variant", (position) => {
    const { container } = render(<NodeAppendix position={position}>x</NodeAppendix>);
    const el = container.firstElementChild as HTMLElement;
    expect(el).toHaveClass("node-appendix");
  });

  it("defaults to position=top when no prop given", () => {
    const { container } = render(<NodeAppendix>x</NodeAppendix>);
    const el = container.firstElementChild as HTMLElement;
    expect(el.className).toContain("-translate-y-full");
  });

  it("merges consumer className", () => {
    const { container } = render(<NodeAppendix className="custom-class">x</NodeAppendix>);
    expect(container.firstElementChild?.className).toContain("custom-class");
  });

  it("forwards children", () => {
    const { getByText } = render(<NodeAppendix>Hello</NodeAppendix>);
    expect(getByText("Hello")).toBeInTheDocument();
  });
});

describe("resolveAppendixPosition", () => {
  it("returns bottom for horizontal (perpendicular to edge axis)", () => {
    expect(resolveAppendixPosition("horizontal")).toBe("bottom");
  });

  it("returns right for vertical (perpendicular to edge axis)", () => {
    expect(resolveAppendixPosition("vertical")).toBe("right");
  });

  it("APPENDIX_POSITION_FOR_ORIENTATION table covers both orientations", () => {
    expect(APPENDIX_POSITION_FOR_ORIENTATION.horizontal).toBe("bottom");
    expect(APPENDIX_POSITION_FOR_ORIENTATION.vertical).toBe("right");
  });
});
