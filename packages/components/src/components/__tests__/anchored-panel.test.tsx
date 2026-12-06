import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { AnchoredPanel, type AnchoredPanelProps } from "../anchored-panel";
import { PANEL_MIN_SIZE } from "../../hooks/use-panel-drag-resize";

/**
 * jsdom has no PointerEvent constructor; React's pointer handlers listen to
 * the native `pointer*` event types, so a MouseEvent of that type with the
 * coordinates is all they need.
 */
const pointer = (el: Element, type: string, clientX: number, clientY: number) =>
  fireEvent(el, new MouseEvent(type, { bubbles: true, cancelable: true, clientX, clientY }));

/** Press at (x0, y0), move to (x1, y1), release — one pointer drag. */
const drag = (el: Element, [x0, y0]: [number, number], [x1, y1]: [number, number]) => {
  pointer(el, "pointerdown", x0, y0);
  pointer(el, "pointermove", x1, y1);
  pointer(el, "pointerup", x1, y1);
};

const mount = (props: Partial<AnchoredPanelProps> = {}) =>
  render(
    <AnchoredPanel title="Edit node" subtitle="Node A" onClose={vi.fn()} {...props}>
      <p>body</p>
    </AnchoredPanel>,
  );

const panel = () => screen.getByRole("dialog");
const header = () => panel().querySelector<HTMLElement>("[data-panel-header]")!;
const grip = () => screen.getByRole("button", { name: "Resize panel" });

describe("AnchoredPanel", () => {
  it("is a dialog named by its title, with a close button", () => {
    const onClose = vi.fn();
    mount({ onClose });
    expect(panel()).toHaveAccessibleName("Edit node");
    fireEvent.click(screen.getByRole("button", { name: "Close" }));
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("caps its content-driven width at maxSize, so it fits a narrow canvas", () => {
    mount({ maxSize: { width: 500, height: 400 } });
    expect(panel().style.maxWidth).toBe("500px");
  });

  describe("opening on a canvas", () => {
    /**
     * Opens a 260×160 panel in a 1000×700 canvas where its anchoring puts
     * its top-left corner at (left, top) — jsdom lays nothing out, so the
     * boxes are faked, the panel's following its offset transform.
     */
    const openAt = (left: number, top: number) => {
      const rects = vi
        .spyOn(HTMLElement.prototype, "getBoundingClientRect")
        .mockImplementation(function (this: HTMLElement) {
          if (this.classList.contains("react-flow")) {
            return {
              left: 0,
              top: 0,
              right: 1000,
              bottom: 700,
              width: 1000,
              height: 700,
            } as DOMRect;
          }
          const shift = /translate\((-?[\d.]+)px, (-?[\d.]+)px\)/.exec(this.style.transform);
          const x = left + (shift ? Number(shift[1]) : 0);
          const y = top + (shift ? Number(shift[2]) : 0);
          return {
            left: x,
            top: y,
            width: 260,
            height: 160,
            right: x + 260,
            bottom: y + 160,
          } as DOMRect;
        });
      render(
        <div className="react-flow">
          <AnchoredPanel title="Edit node" movable resizable anchorSide="bottom">
            <p>body</p>
          </AnchoredPanel>
        </div>,
      );
      return rects;
    };

    it("stays exactly where its anchor puts it when it fits", () => {
      const rects = openAt(300, 200);
      try {
        expect(panel().style.transform).toBe("");
      } finally {
        rects.mockRestore();
      }
    });

    it("slides sideways onto the canvas when it would hang past an edge", () => {
      // Centred on an anchor 40px from the left edge: it would start at -90.
      const rects = openAt(-90, 200);
      try {
        // -90 → the 8px margin.
        expect(panel().style.transform).toBe("translate(98px, 0px)");
      } finally {
        rects.mockRestore();
      }
    });

    it("slides up when the canvas is too short for it below its node — Save row on screen", () => {
      const rects = openAt(300, 650);
      try {
        // Bottom at 810 → 700 - 8: up by 118.
        expect(panel().style.transform).toBe("translate(0px, -118px)");
      } finally {
        rects.mockRestore();
      }
    });

    it("slides down when it opened above its node past the top — header on screen", () => {
      const rects = openAt(300, -58);
      try {
        expect(panel().style.transform).toBe("translate(0px, 66px)");
      } finally {
        rects.mockRestore();
      }
    });

    it("goes back to where it opened when reset, not off the canvas", () => {
      const rects = openAt(-90, 650);
      try {
        expect(panel().style.transform).toBe("translate(98px, -118px)");
        drag(header(), [100, 560], [160, 500]);
        expect(panel().style.transform).not.toBe("translate(98px, -118px)");
        fireEvent.doubleClick(header());
        expect(panel().style.transform).toBe("translate(98px, -118px)");
      } finally {
        rects.mockRestore();
      }
    });
  });

  it("offers no move/resize affordances unless asked", () => {
    mount();
    expect(screen.queryByRole("button", { name: "Move panel" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Resize panel" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Expand panel" })).not.toBeInTheDocument();
    drag(header(), [0, 0], [50, 50]);
    expect(panel().style.transform).toBe("");
  });

  describe("movable", () => {
    it("moves by the pointer delta when its header is dragged", () => {
      mount({ movable: true });
      drag(header(), [100, 100], [130, 120]);
      expect(panel().style.transform).toBe("translate(30px, 20px)");
    });

    it("accumulates successive drags", () => {
      mount({ movable: true });
      drag(header(), [0, 0], [10, 10]);
      drag(header(), [0, 0], [-30, 5]);
      expect(panel().style.transform).toBe("translate(-20px, 15px)");
    });

    it("does not start a drag from a header button — it stays a click", () => {
      const onClose = vi.fn();
      mount({ movable: true, onClose });
      const close = screen.getByRole("button", { name: "Close" });
      drag(close, [0, 0], [40, 40]);
      fireEvent.click(close);
      expect(panel().style.transform).toBe("");
      expect(onClose).toHaveBeenCalledTimes(1);
    });

    it("nudges with the arrow keys on its move grip (Shift for big steps)", () => {
      mount({ movable: true });
      const move = screen.getByRole("button", { name: "Move panel" });
      fireEvent.keyDown(move, { key: "ArrowRight" });
      fireEvent.keyDown(move, { key: "ArrowDown", shiftKey: true });
      expect(panel().style.transform).toBe("translate(10px, 50px)");
    });

    it("double-clicking the header puts it back", () => {
      mount({ movable: true });
      drag(header(), [0, 0], [40, 40]);
      fireEvent.doubleClick(header());
      expect(panel().style.transform).toBe("");
    });
  });

  describe("resizable", () => {
    // jsdom lays nothing out (offsetWidth 0), so a resize starts from the
    // minimum size.
    const start = PANEL_MIN_SIZE;

    it("drags its corner grip to a new size, keeping the top-left corner still", () => {
      mount({ resizable: true, anchorAlign: "center", anchorSide: "bottom" });
      drag(grip(), [0, 0], [40, 30]);
      expect(panel().style.width).toBe(`${start.width + 40}px`);
      expect(panel().style.height).toBe(`${start.height + 30}px`);
      // Centred on its anchor: half the width gain shifts it back right.
      expect(panel().style.transform).toBe("translate(20px, 0px)");
      expect(panel()).toHaveAttribute("data-resized", "true");
    });

    it("compensates the height too when it opened above its anchor", () => {
      mount({ resizable: true, anchorAlign: "start", anchorSide: "top" });
      drag(grip(), [0, 0], [10, 40]);
      expect(panel().style.transform).toBe("translate(0px, 40px)");
    });

    it("never grows past maxSize or shrinks below the minimum", () => {
      mount({ resizable: true, maxSize: { width: 300, height: 200 } });
      drag(grip(), [0, 0], [500, 500]);
      expect(panel().style.width).toBe("300px");
      expect(panel().style.height).toBe("200px");
      drag(grip(), [0, 0], [-900, -900]);
      expect(panel().style.width).toBe(`${start.width}px`);
      expect(panel().style.height).toBe(`${start.height}px`);
    });

    it("resizes with the arrow keys on its grip", () => {
      mount({ resizable: true, anchorAlign: "start" });
      fireEvent.keyDown(grip(), { key: "ArrowRight", shiftKey: true });
      fireEvent.keyDown(grip(), { key: "ArrowDown" });
      expect(panel().style.width).toBe(`${start.width + 50}px`);
      expect(panel().style.height).toBe(`${start.height + 10}px`);
    });

    it("drops the content height budget once the user picks a size", () => {
      mount({ resizable: true, maxHeight: 300 });
      expect(panel().style.maxHeight).toBe("300px");
      drag(grip(), [0, 0], [0, 20]);
      expect(panel().style.maxHeight).toBe("");
    });

    it("expands in one click and collapses back to its content-driven size", () => {
      mount({ resizable: true, maxSize: { width: 500, height: 900 } });
      const toggle = screen.getByRole("button", { name: "Expand panel" });
      fireEvent.click(toggle);
      expect(panel()).toHaveAttribute("data-expanded", "true");
      // The default expanded width (640) is clamped to maxSize.
      expect(panel().style.width).toBe("500px");
      const collapse = screen.getByRole("button", { name: "Collapse panel" });
      expect(collapse).toHaveAttribute("aria-pressed", "true");

      fireEvent.click(collapse);
      expect(panel()).toHaveAttribute("data-expanded", "false");
      expect(panel().style.width).toBe("");
    });

    it("collapsing restores the position it had before expanding", () => {
      mount({ resizable: true, movable: true });
      drag(header(), [0, 0], [25, 15]);
      fireEvent.click(screen.getByRole("button", { name: "Expand panel" }));
      fireEvent.click(screen.getByRole("button", { name: "Collapse panel" }));
      expect(panel().style.transform).toBe("translate(25px, 15px)");
    });

    it("double-clicking the header resets size and position", () => {
      mount({ resizable: true, movable: true });
      drag(grip(), [0, 0], [40, 40]);
      drag(header(), [0, 0], [40, 40]);
      fireEvent.doubleClick(header());
      expect(panel().style.width).toBe("");
      expect(panel().style.transform).toBe("");
      expect(panel()).toHaveAttribute("data-resized", "false");
    });
  });

  describe("inside a canvas", () => {
    /** The canvas (`.react-flow`) the panel must stay inside. */
    const CANVAS = { left: 0, top: 0, right: 1000, bottom: 700 };

    /**
     * jsdom lays nothing out, so fake what the browser would do: the canvas
     * has a size, and the panel sits where its anchoring puts it — attached
     * at (ax, ay), opening on `side`, aligned `align` — plus its offset
     * transform, at its current (style or minimum) size.
     */
    const mountInCanvas = (
      props: Partial<AnchoredPanelProps> & Required<Pick<AnchoredPanelProps, "anchorSide">>,
      [ax, ay]: [number, number],
      bounds = CANVAS,
    ) => {
      const view = render(
        <div className="react-flow">
          <AnchoredPanel title="Edit node" movable resizable {...props}>
            <p>body</p>
          </AnchoredPanel>
        </div>,
      );
      const canvas = view.container.querySelector<HTMLElement>(".react-flow")!;
      canvas.getBoundingClientRect = () =>
        ({
          ...bounds,
          width: bounds.right - bounds.left,
          height: bounds.bottom - bounds.top,
        }) as unknown as DOMRect;
      const el = panel();
      el.getBoundingClientRect = () => {
        const shift = /translate\((-?[\d.]+)px, (-?[\d.]+)px\)/.exec(el.style.transform);
        const width = el.style.width ? parseFloat(el.style.width) : PANEL_MIN_SIZE.width;
        const height = el.style.height ? parseFloat(el.style.height) : PANEL_MIN_SIZE.height;
        const alignShift = { start: 0, center: 0.5, end: 1 }[props.anchorAlign ?? "center"];
        const left = ax - width * alignShift + (shift ? Number(shift[1]) : 0);
        const top =
          (props.anchorSide === "top" ? ay - height : ay) + (shift ? Number(shift[2]) : 0);
        return { left, top, width, height, right: left + width, bottom: top + height } as DOMRect;
      };
      return el;
    };

    it("expanding a panel opened above its node keeps its header on screen", () => {
      // Pinned by its bottom edge at y=300: growing to 560 tall would put
      // its top — header and move grip — at -260, cut off by the canvas.
      const el = mountInCanvas({ anchorSide: "top", anchorAlign: "center" }, [500, 300]);
      fireEvent.click(screen.getByRole("button", { name: "Expand panel" }));
      const box = el.getBoundingClientRect();
      expect(box.top).toBe(CANVAS.top + 8);
      expect(box.bottom).toBeLessThanOrEqual(CANVAS.bottom - 8);
      expect(box.left).toBeGreaterThanOrEqual(CANVAS.left + 8);
      expect(box.right).toBeLessThanOrEqual(CANVAS.right - 8);
    });

    it("expanding near the bottom-right corner shifts it back inside", () => {
      const el = mountInCanvas({ anchorSide: "bottom", anchorAlign: "end" }, [990, 500]);
      fireEvent.click(screen.getByRole("button", { name: "Expand panel" }));
      const box = el.getBoundingClientRect();
      expect(box.bottom).toBe(CANVAS.bottom - 8);
      expect(box.right).toBeLessThanOrEqual(CANVAS.right - 8);
      expect(box.top).toBeGreaterThanOrEqual(CANVAS.top + 8);
    });

    it("expands to its full size when the canvas has room for it", () => {
      const el = mountInCanvas({ anchorSide: "bottom" }, [500, 100]);
      fireEvent.click(screen.getByRole("button", { name: "Expand panel" }));
      expect(el.style.width).toBe("640px");
      expect(el.style.height).toBe("560px");
    });

    it("never expands bigger than the canvas", () => {
      const small = { left: 0, top: 0, right: 600, bottom: 400 };
      const el = mountInCanvas({ anchorSide: "bottom" }, [300, 100], small);
      fireEvent.click(screen.getByRole("button", { name: "Expand panel" }));
      expect(el.style.width).toBe(`${600 - 16}px`);
      expect(el.style.height).toBe(`${400 - 16}px`);
      expect(el.getBoundingClientRect()).toMatchObject({ top: 8, left: 8 });
    });

    it("collapsing puts it back where it was", () => {
      const el = mountInCanvas({ anchorSide: "top" }, [500, 300]);
      const before = el.getBoundingClientRect();
      fireEvent.click(screen.getByRole("button", { name: "Expand panel" }));
      fireEvent.click(screen.getByRole("button", { name: "Collapse panel" }));
      expect(el.getBoundingClientRect()).toMatchObject({ top: before.top, left: before.left });
    });

    it("dragging stops at the canvas edge, so the header cannot be lost", () => {
      const el = mountInCanvas({ anchorSide: "bottom" }, [500, 100]);
      drag(header(), [500, 110], [500, -400]);
      expect(el.getBoundingClientRect().top).toBe(CANVAS.top + 8);
      drag(header(), [500, 110], [2000, 110]);
      expect(el.getBoundingClientRect().right).toBe(CANVAS.right - 8);
    });

    it("the arrow keys stop at the canvas edge too", () => {
      const el = mountInCanvas({ anchorSide: "bottom" }, [500, 12]);
      const move = screen.getByRole("button", { name: "Move panel" });
      fireEvent.keyDown(move, { key: "ArrowUp", shiftKey: true });
      expect(el.getBoundingClientRect().top).toBe(CANVAS.top + 8);
    });

    it("expands to the size it is given, when the canvas has room", () => {
      const el = mountInCanvas(
        { anchorSide: "bottom", expandedSize: { width: 900, height: 600 } },
        [500, 50],
      );
      fireEvent.click(screen.getByRole("button", { name: "Expand panel" }));
      expect(el.style.width).toBe("900px");
      expect(el.style.height).toBe("600px");
    });

    it("a corner-grip resize stops at the canvas edge", () => {
      const el = mountInCanvas({ anchorSide: "bottom", anchorAlign: "start" }, [700, 500]);
      drag(grip(), [0, 0], [400, 400]);
      const box = el.getBoundingClientRect();
      expect(box.right).toBe(CANVAS.right - 8);
      expect(box.bottom).toBe(CANVAS.bottom - 8);
    });
  });
});
