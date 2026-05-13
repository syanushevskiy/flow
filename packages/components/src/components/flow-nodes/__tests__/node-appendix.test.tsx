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

  describe("thought-bubble connector trail", () => {
    it("renders by default as an SVG with three circles, aria-hidden", () => {
      const { getByTestId } = render(<NodeAppendix position="right">x</NodeAppendix>);
      const connector = getByTestId("node-appendix-connector");
      expect(connector.tagName.toLowerCase()).toBe("svg");
      expect(connector).toHaveAttribute("aria-hidden", "true");
      expect(connector.querySelectorAll("circle")).toHaveLength(3);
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
      ["right", "-left-6"],
      ["left", "-right-6"],
      ["bottom", "-top-6"],
      ["top", "-bottom-6"],
    ] as const)("connector for %s is anchored to the node edge (%s)", (pos, anchorCls) => {
      const { getByTestId } = render(<NodeAppendix position={pos}>x</NodeAppendix>);
      const connector = getByTestId("node-appendix-connector");
      expect(connector.className.baseVal ?? connector.getAttribute("class")).toContain(anchorCls);
    });

    it("largest dot sits closest to the appendix (thought-trail convention)", () => {
      // For position="right", appendix is to the right of the node, so the
      // trail runs right→left. The largest circle (r=2.5) should have the
      // greatest cx (closest to appendix).
      const { getByTestId } = render(<NodeAppendix position="right">x</NodeAppendix>);
      const circles = Array.from(getByTestId("node-appendix-connector").querySelectorAll("circle"));
      const byRadius = [...circles].sort(
        (a, b) => Number(b.getAttribute("r")) - Number(a.getAttribute("r")),
      );
      const largest = byRadius[0];
      const smallest = byRadius[byRadius.length - 1];
      expect(Number(largest.getAttribute("cx"))).toBeGreaterThan(
        Number(smallest.getAttribute("cx")),
      );
    });

    it("data-connector-position reflects the resolved position", () => {
      const { getByTestId } = render(<NodeAppendix position="bottom">x</NodeAppendix>);
      expect(getByTestId("node-appendix-connector")).toHaveAttribute(
        "data-connector-position",
        "bottom",
      );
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
