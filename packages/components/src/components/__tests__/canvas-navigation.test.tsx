import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, within } from "@testing-library/react";
import { ReactFlow, ReactFlowProvider, type Node } from "@xyflow/react";
import { CanvasNavigation, type CanvasNavigationProps } from "../canvas-navigation";
import {
  NAVIGATION_SHORTCUTS,
  isOwnedByFocus,
  navigationActionFor,
} from "../canvas-navigation/navigation-shortcuts";

/** React Flow's camera, replaced by spies — zooms animate, which jsdom cannot run. */
const camera = vi.hoisted(() => ({
  zoomIn: vi.fn(),
  zoomOut: vi.fn(),
  zoomTo: vi.fn(),
  fitView: vi.fn(),
}));

vi.mock("@xyflow/react", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@xyflow/react")>();
  return { ...actual, useReactFlow: () => ({ ...actual.useReactFlow(), ...camera }) };
});

beforeEach(() => {
  for (const spy of Object.values(camera)) spy.mockClear();
});

const key = (init: Partial<KeyboardEvent>) =>
  navigationActionFor({
    key: "",
    code: "",
    shiftKey: false,
    ctrlKey: false,
    metaKey: false,
    altKey: false,
    ...init,
  });

describe("navigationActionFor", () => {
  it("reads + / = as zoom in and - / _ as zoom out", () => {
    expect(key({ key: "+", shiftKey: true })).toBe("zoomIn");
    expect(key({ key: "=" })).toBe("zoomIn");
    expect(key({ key: "-" })).toBe("zoomOut");
    expect(key({ key: "_", shiftKey: true })).toBe("zoomOut");
  });

  it("reads Shift + 0 / 1 / 2 by key position, whatever the layout prints", () => {
    expect(key({ code: "Digit0", key: ")", shiftKey: true })).toBe("zoomToActualSize");
    expect(key({ code: "Digit1", key: "!", shiftKey: true })).toBe("zoomToFit");
    expect(key({ code: "Digit2", key: "@", shiftKey: true })).toBe("zoomToSelection");
    expect(key({ code: "Digit1", key: "1" })).toBeNull();
  });

  it("reads M as the minimap toggle", () => {
    expect(key({ key: "m" })).toBe("toggleMinimap");
    expect(key({ key: "M", shiftKey: true })).toBeNull();
  });

  it("leaves Ctrl / ⌘ / Alt combinations to the browser", () => {
    expect(key({ key: "+", ctrlKey: true })).toBeNull();
    expect(key({ key: "-", metaKey: true })).toBeNull();
    expect(key({ key: "m", altKey: true })).toBeNull();
  });

  it("ignores every other key", () => {
    expect(key({ key: "a" })).toBeNull();
    expect(key({ key: "Backspace" })).toBeNull();
  });
});

describe("isOwnedByFocus", () => {
  it("is true while typing in a field, working a menu, or inside a nokey area", () => {
    document.body.innerHTML = `
      <input id="field" />
      <textarea id="area"></textarea>
      <div role="menu"><div id="item" role="menuitem"></div></div>
      <div class="nokey"><button id="in-form"></button></div>
      <button id="plain"></button>`;
    const el = (id: string) => document.getElementById(id);
    expect(isOwnedByFocus(el("field"))).toBe(true);
    expect(isOwnedByFocus(el("area"))).toBe(true);
    expect(isOwnedByFocus(el("item"))).toBe(true);
    expect(isOwnedByFocus(el("in-form"))).toBe(true);
    expect(isOwnedByFocus(el("plain"))).toBe(false);
    expect(isOwnedByFocus(document.body)).toBe(false);
    document.body.innerHTML = "";
  });
});

describe("CanvasNavigation", () => {
  const nodes: Node[] = [
    { id: "a", position: { x: 0, y: 0 }, data: {} },
    { id: "b", position: { x: 300, y: 0 }, data: {} },
  ];

  const mount = (props: Partial<CanvasNavigationProps> = {}, flowNodes: Node[] = nodes) =>
    render(
      <ReactFlowProvider>
        <div style={{ width: 800, height: 600 }}>
          <ReactFlow nodes={flowNodes} edges={[]} defaultViewport={{ x: 0, y: 0, zoom: 1 }}>
            <CanvasNavigation {...props} />
            <input aria-label="A field" />
          </ReactFlow>
        </div>
      </ReactFlowProvider>,
    );

  const bar = () => screen.getByRole("group", { name: "Canvas navigation" });
  const press = (init: KeyboardEventInit) => fireEvent.keyDown(document.body, init);
  const openZoomMenu = () =>
    fireEvent.keyDown(screen.getByRole("button", { name: "Zoom 100%" }), { key: "Enter" });

  it("is one compact bar: zoom out, zoom level, zoom in, fit, minimap", () => {
    mount({ onShowMinimapChange: () => {} });
    const names = within(bar())
      .getAllByRole("button")
      .map((b) => b.getAttribute("aria-label") ?? b.textContent);
    expect(names).toEqual(["Zoom out", "Zoom 100%", "Zoom in", "Fit view", "Minimap"]);
  });

  it("sits bottom-left by default", () => {
    const { container } = mount();
    expect(bar().closest(".react-flow__panel")).toHaveClass("bottom", "left");
    expect(container.querySelector(".react-flow__panel.bottom.center")).toBeNull();
  });

  it("shows the zoom level, with the word Zoom for screen readers", () => {
    mount();
    expect(screen.getByRole("button", { name: "Zoom 100%" })).toHaveTextContent("100%");
  });

  it("keeps the visible word in the Fit button's name", () => {
    mount();
    expect(screen.getByRole("button", { name: "Fit view" })).toHaveTextContent("Fit");
  });

  it("zooms in, zooms out and fits from its buttons", () => {
    mount();
    fireEvent.click(screen.getByRole("button", { name: "Zoom in" }));
    expect(camera.zoomIn).toHaveBeenCalledWith({ duration: 300 });
    fireEvent.click(screen.getByRole("button", { name: "Zoom out" }));
    expect(camera.zoomOut).toHaveBeenCalledWith({ duration: 300 });
    fireEvent.click(screen.getByRole("button", { name: "Fit view" }));
    expect(camera.fitView).toHaveBeenCalledWith({ duration: 300, padding: 0.2 });
  });

  describe("zoom menu", () => {
    it("lists every zoom action with its shortcut", () => {
      mount({ onShowMinimapChange: () => {} });
      openZoomMenu();
      const items = screen.getAllByRole("menuitem").map((item) => item.textContent);
      expect(items).toEqual([
        `Zoom in${NAVIGATION_SHORTCUTS.zoomIn}`,
        `Zoom out${NAVIGATION_SHORTCUTS.zoomOut}`,
        `Zoom to 100%${NAVIGATION_SHORTCUTS.zoomToActualSize}`,
        `Zoom to fit${NAVIGATION_SHORTCUTS.zoomToFit}`,
        `Zoom to selection${NAVIGATION_SHORTCUTS.zoomToSelection}`,
        `Show minimap${NAVIGATION_SHORTCUTS.toggleMinimap}`,
      ]);
    });

    it("zooms to 100% and fits from its items", () => {
      mount();
      openZoomMenu();
      fireEvent.click(screen.getByRole("menuitem", { name: /Zoom to 100%/ }));
      expect(camera.zoomTo).toHaveBeenCalledWith(1, { duration: 300 });
      openZoomMenu();
      fireEvent.click(screen.getByRole("menuitem", { name: /Zoom to fit/ }));
      expect(camera.fitView).toHaveBeenCalledWith({ duration: 300, padding: 0.2 });
    });

    it("offers zoom to selection only while something is selected", () => {
      mount();
      openZoomMenu();
      expect(screen.getByRole("menuitem", { name: /Zoom to selection/ })).toHaveAttribute(
        "aria-disabled",
        "true",
      );
    });

    it("leaves out the minimap item when the host has no minimap", () => {
      mount();
      openZoomMenu();
      expect(screen.queryByRole("menuitem", { name: /minimap/ })).not.toBeInTheDocument();
    });
  });

  describe("minimap", () => {
    it("is off by default — only the toggle shows", () => {
      mount({ onShowMinimapChange: () => {} });
      expect(screen.getByRole("button", { name: "Minimap" })).toHaveAttribute(
        "aria-pressed",
        "false",
      );
      expect(screen.queryByTestId("rf__minimap")).not.toBeInTheDocument();
    });

    it("opens above the bar, in the same corner, when shown", () => {
      mount({ showMinimap: true, onShowMinimapChange: () => {} });
      expect(screen.getByRole("button", { name: "Minimap" })).toHaveAttribute(
        "aria-pressed",
        "true",
      );
      const minimap = screen.getByTestId("rf__minimap");
      expect(minimap).toHaveClass("bottom", "left");
      expect(minimap.style.marginBottom).toBe("63px");
    });

    it("reports the flipped state from the toggle and from M", () => {
      const onShowMinimapChange = vi.fn();
      mount({ showMinimap: false, onShowMinimapChange });
      fireEvent.click(screen.getByRole("button", { name: "Minimap" }));
      expect(onShowMinimapChange).toHaveBeenLastCalledWith(true);
      press({ key: "m" });
      expect(onShowMinimapChange).toHaveBeenCalledTimes(2);
    });

    it("has no toggle and no map when the host does not wire it", () => {
      mount({ showMinimap: true });
      expect(screen.queryByRole("button", { name: "Minimap" })).not.toBeInTheDocument();
      expect(screen.queryByTestId("rf__minimap")).not.toBeInTheDocument();
    });
  });

  describe("keyboard shortcuts", () => {
    it("zoom in, out, to 100% and to fit", () => {
      mount();
      press({ key: "+" });
      expect(camera.zoomIn).toHaveBeenCalledTimes(1);
      press({ key: "-" });
      expect(camera.zoomOut).toHaveBeenCalledTimes(1);
      press({ key: ")", code: "Digit0", shiftKey: true });
      expect(camera.zoomTo).toHaveBeenCalledWith(1, { duration: 300 });
      press({ key: "!", code: "Digit1", shiftKey: true });
      expect(camera.fitView).toHaveBeenCalledWith({ duration: 300, padding: 0.2 });
    });

    it("zoom to the selected node, capped so a single node is not blown up", () => {
      mount({}, [{ ...nodes[0], selected: true }, nodes[1]]);
      press({ key: "@", code: "Digit2", shiftKey: true });
      expect(camera.fitView).toHaveBeenCalledWith({
        nodes: [{ id: "a" }],
        duration: 300,
        padding: 0.2,
        maxZoom: 1.25,
      });
    });

    it("do nothing for zoom to selection while nothing is selected", () => {
      mount();
      press({ key: "@", code: "Digit2", shiftKey: true });
      expect(camera.fitView).not.toHaveBeenCalled();
    });

    it("leave keys typed into a field alone", () => {
      mount({ onShowMinimapChange: vi.fn() });
      const field = screen.getByLabelText("A field");
      fireEvent.keyDown(field, { key: "-" });
      fireEvent.keyDown(field, { key: "m" });
      expect(camera.zoomOut).not.toHaveBeenCalled();
    });

    it("leave a key someone else already handled alone", () => {
      mount();
      const handled = new KeyboardEvent("keydown", { key: "+", bubbles: true, cancelable: true });
      handled.preventDefault();
      document.body.dispatchEvent(handled);
      expect(camera.zoomIn).not.toHaveBeenCalled();
    });

    it("can be switched off", () => {
      mount({ shortcuts: false });
      press({ key: "+" });
      expect(camera.zoomIn).not.toHaveBeenCalled();
    });
  });
});
