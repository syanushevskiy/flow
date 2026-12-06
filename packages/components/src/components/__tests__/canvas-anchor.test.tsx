import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import { ReactFlow, ReactFlowProvider, type Edge, type Node } from "@xyflow/react";
import {
  CANVAS_ANCHOR_Z_INDEX,
  CanvasAnchor,
  canvasAnchorTransform,
  type CanvasAnchorTarget,
} from "../canvas-anchor";

describe("canvasAnchorTransform", () => {
  const box = { x: 100, y: 50, width: 200, height: 40 };
  const identity: [number, number, number] = [0, 0, 1];

  it("opens below the box, centred on it", () => {
    expect(canvasAnchorTransform(box, identity, "bottom", 12, "center")).toBe(
      "translate(200px, 102px) translate(-50%, 0)",
    );
  });

  it("opens above the box, pinned by its own bottom edge", () => {
    expect(canvasAnchorTransform(box, identity, "top", 12, "center")).toBe(
      "translate(200px, 38px) translate(-50%, -100%)",
    );
  });

  it("lines up with the box's left or right edge", () => {
    expect(canvasAnchorTransform(box, identity, "bottom", 0, "start")).toBe(
      "translate(100px, 90px) translate(0%, 0)",
    );
    expect(canvasAnchorTransform(box, identity, "bottom", 0, "end")).toBe(
      "translate(300px, 90px) translate(-100%, 0)",
    );
  });

  it("follows pan and zoom, keeping the gap at screen scale", () => {
    // Zoomed to 50% and panned by (10, 20): the box's bottom-centre lands
    // at (200 * 0.5 + 10, 90 * 0.5 + 20) — the 12px gap is not zoomed.
    expect(canvasAnchorTransform(box, [10, 20, 0.5], "bottom", 12, "center")).toBe(
      "translate(110px, 77px) translate(-50%, 0)",
    );
  });

  it("treats an edge's anchor point as a box with no size", () => {
    const point = { x: 150, y: 70, width: 0, height: 0 };
    expect(canvasAnchorTransform(point, identity, "bottom", 20, "end")).toBe(
      "translate(150px, 90px) translate(-100%, 0)",
    );
  });
});

describe("CanvasAnchor", () => {
  const nodes: Node[] = [
    { id: "a", position: { x: 0, y: 0 }, data: {} },
    { id: "b", position: { x: 300, y: 0 }, data: {} },
  ];
  const edges: Edge[] = [{ id: "e1", source: "a", target: "b" }];

  const mount = (target: CanvasAnchorTarget) =>
    render(
      <ReactFlowProvider>
        <div style={{ width: 800, height: 600 }}>
          <ReactFlow nodes={nodes} edges={edges}>
            <CanvasAnchor target={target}>
              <span>anchored</span>
            </CanvasAnchor>
          </ReactFlow>
        </div>
      </ReactFlowProvider>,
    );

  it("renders into the React Flow root, outside the renderer, above the panels", () => {
    const { container } = mount({ kind: "node", id: "a" });
    const anchor = screen.getByText("anchored").parentElement!;
    expect(anchor).toHaveClass("react-flow__canvas-anchor");
    expect(anchor).toHaveAttribute("data-kind", "node");
    expect(anchor).toHaveAttribute("data-id", "a");
    expect(anchor.parentElement).toBe(container.querySelector(".react-flow"));
    expect(container.querySelector(".react-flow__renderer")).not.toContainElement(anchor);
    // React Flow's panels sit at z-index 5.
    expect(Number(anchor.style.zIndex)).toBe(CANVAS_ANCHOR_Z_INDEX);
    expect(CANVAS_ANCHOR_Z_INDEX).toBeGreaterThan(5);
  });

  it("anchors to an edge", () => {
    mount({ kind: "edge", id: "e1" });
    const anchor = screen.getByText("anchored").parentElement!;
    expect(anchor).toHaveAttribute("data-kind", "edge");
    expect(anchor.style.transform).toMatch(/translate\(-50%, 0\)$/);
  });

  it("renders nothing for an unknown node or edge", () => {
    mount({ kind: "node", id: "ghost" });
    expect(screen.queryByText("anchored")).not.toBeInTheDocument();
  });
});
