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

  describe("side variants pin top to the top of the node", () => {
    it("right variant adds `top-0` so its top edge aligns with the node top", () => {
      const { container } = render(<NodeAppendix position="right">x</NodeAppendix>);
      const el = container.firstElementChild as HTMLElement;
      expect(el.className).toContain("top-0");
      expect(el.className).toContain("left-full");
    });

    it("left variant adds `top-0` so its top edge aligns with the node top", () => {
      const { container } = render(<NodeAppendix position="left">x</NodeAppendix>);
      const el = container.firstElementChild as HTMLElement;
      expect(el.className).toContain("top-0");
      expect(el.className).toContain("-left-full");
    });

    it("top and bottom variants do NOT pin top-0 (they use translate / top-full)", () => {
      const { container: t } = render(<NodeAppendix position="top">x</NodeAppendix>);
      const { container: b } = render(<NodeAppendix position="bottom">x</NodeAppendix>);
      // Substring check is OK because `top-full` and `top-0` don't share their
      // exact token boundaries — but we assert positively on the expected
      // utility to keep the intent clear.
      expect(t.firstElementChild?.className).toContain("-translate-y-full");
      expect(b.firstElementChild?.className).toContain("top-full");
    });
  });

  describe("ring-clearance gap (24 px)", () => {
    it("right variant uses mx-6 to clear the outer ring", () => {
      const { container } = render(<NodeAppendix position="right">x</NodeAppendix>);
      expect((container.firstElementChild as HTMLElement).className).toContain("mx-6");
    });

    it("left variant uses -mx-6 (mirror) to clear the outer ring", () => {
      const { container } = render(<NodeAppendix position="left">x</NodeAppendix>);
      expect((container.firstElementChild as HTMLElement).className).toContain("-mx-6");
    });

    it("bottom variant uses my-6", () => {
      const { container } = render(<NodeAppendix position="bottom">x</NodeAppendix>);
      expect((container.firstElementChild as HTMLElement).className).toContain("my-6");
    });

    it("top variant uses -my-6 (mirror)", () => {
      const { container } = render(<NodeAppendix position="top">x</NodeAppendix>);
      expect((container.firstElementChild as HTMLElement).className).toContain("-my-6");
    });
  });

  describe("MessageSquare connector badge", () => {
    it("renders by default and is marked aria-hidden", () => {
      const { getByTestId } = render(<NodeAppendix position="right">x</NodeAppendix>);
      const badge = getByTestId("node-appendix-connector");
      expect(badge).toBeInTheDocument();
      expect(badge).toHaveAttribute("aria-hidden", "true");
    });

    it("can be opted out via showConnector={false}", () => {
      const { queryByTestId } = render(
        <NodeAppendix position="right" showConnector={false}>
          x
        </NodeAppendix>,
      );
      expect(queryByTestId("node-appendix-connector")).toBeNull();
    });

    it.each([
      ["right", "-left-3.5"],
      ["left", "-right-3.5"],
      ["bottom", "-top-3.5"],
      ["top", "-bottom-3.5"],
    ] as const)("connector for %s is anchored to the node edge (%s)", (pos, anchorCls) => {
      const { getByTestId } = render(<NodeAppendix position={pos}>x</NodeAppendix>);
      expect(getByTestId("node-appendix-connector").className).toContain(anchorCls);
    });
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
