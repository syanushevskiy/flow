import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import {
  Position,
  ReactFlow,
  ReactFlowProvider,
  type Edge,
  type InternalNode,
} from "@xyflow/react";
import type { EdgeRoutingData } from "com.db.tws.xsight.flow.api";
import { edgeAnchorPoint } from "../edge-anchor.utils";
import { EdgeToolbar } from "../edge-toolbar";

/** Just enough of an InternalNode for the anchor maths. */
const internalNode = (
  x: number,
  y: number,
  opts: {
    width?: number;
    height?: number;
    source?: { id?: string; x: number; y: number }[];
    target?: { id?: string; x: number; y: number }[];
  } = {},
): InternalNode =>
  ({
    measured: { width: opts.width ?? 100, height: opts.height ?? 40 },
    internals: {
      positionAbsolute: { x, y },
      handleBounds: {
        source: (opts.source ?? []).map((h) => ({ id: h.id ?? null, ...h, width: 10, height: 10 })),
        target: (opts.target ?? []).map((h) => ({ id: h.id ?? null, ...h, width: 10, height: 10 })),
      },
    },
  }) as unknown as InternalNode;

const edge = (extra: Partial<Edge> = {}): Edge => ({
  id: "e1",
  source: "a",
  target: "b",
  ...extra,
});

describe("edgeAnchorPoint", () => {
  it("is null for an unknown edge", () => {
    expect(edgeAnchorPoint(undefined, internalNode(0, 0), internalNode(0, 0))).toBeNull();
  });

  it("uses the ELK route's arc-length midpoint when the edge is routed", () => {
    const routing: EdgeRoutingData = {
      mode: "ORTHOGONAL",
      sections: [
        {
          id: "s",
          startPoint: { x: 0, y: 0 },
          bendPoints: [{ x: 100, y: 0 }],
          endPoint: { x: 100, y: 100 },
        },
      ],
    } as EdgeRoutingData;
    // Total length 200 → midpoint is the bend corner.
    expect(edgeAnchorPoint(edge({ data: { routing } }), undefined, undefined)).toEqual({
      x: 100,
      y: 0,
    });
  });

  it("falls back to the midpoint between the two handles", () => {
    const source = internalNode(0, 0, { source: [{ x: 95, y: 15 }] }); // centre (100, 20)
    const target = internalNode(300, 100, { target: [{ x: -5, y: 15 }] }); // centre (300, 120)
    expect(edgeAnchorPoint(edge(), source, target)).toEqual({ x: 200, y: 70 });
  });

  it("picks the handle named by sourceHandle/targetHandle", () => {
    const source = internalNode(0, 0, {
      source: [
        { id: "top", x: 45, y: -5 }, // centre (50, 0)
        { id: "bottom", x: 45, y: 35 }, // centre (50, 40)
      ],
    });
    const target = internalNode(0, 200, { target: [{ x: 45, y: -5 }] }); // centre (50, 200)
    expect(edgeAnchorPoint(edge({ sourceHandle: "bottom" }), source, target)).toEqual({
      x: 50,
      y: 120,
    });
  });

  it("uses node centres while the handles are not measured yet", () => {
    const source = internalNode(0, 0); // centre (50, 20)
    const target = internalNode(200, 0); // centre (250, 20)
    expect(edgeAnchorPoint(edge(), source, target)).toEqual({ x: 150, y: 20 });
  });

  it("is null when an endpoint node is unknown (and there is no route)", () => {
    expect(edgeAnchorPoint(edge(), internalNode(0, 0), undefined)).toBeNull();
  });
});

describe("EdgeToolbar", () => {
  const nodes = [
    { id: "a", position: { x: 0, y: 0 }, data: {} },
    { id: "b", position: { x: 300, y: 0 }, data: {} },
  ];

  const mount = (ui: React.ReactNode, edges: Edge[] = [edge()]) =>
    render(
      <ReactFlowProvider>
        <div style={{ width: 800, height: 600 }}>
          <ReactFlow nodes={nodes} edges={edges}>
            {ui}
          </ReactFlow>
        </div>
      </ReactFlowProvider>,
    );

  it("renders its children into the canvas overlay layer when visible", () => {
    const { container } = mount(
      <EdgeToolbar edgeId="e1" isVisible>
        <span>edge tools</span>
      </EdgeToolbar>,
    );
    const toolbar = screen.getByText("edge tools").parentElement!;
    expect(toolbar).toHaveClass("react-flow__edge-toolbar");
    expect(toolbar).toHaveAttribute("data-id", "e1");
    expect(container.querySelector(".react-flow__renderer")).toContainElement(toolbar);
  });

  it("renders nothing for an unselected edge when isVisible is omitted", () => {
    mount(
      <EdgeToolbar edgeId="e1">
        <span>edge tools</span>
      </EdgeToolbar>,
    );
    expect(screen.queryByText("edge tools")).not.toBeInTheDocument();
  });

  it("shows for a selected edge when isVisible is omitted", () => {
    mount(
      <EdgeToolbar edgeId="e1">
        <span>edge tools</span>
      </EdgeToolbar>,
      [edge({ selected: true })],
    );
    expect(screen.getByText("edge tools")).toBeInTheDocument();
  });

  it("renders nothing for an unknown edge", () => {
    mount(
      <EdgeToolbar edgeId="ghost" isVisible>
        <span>edge tools</span>
      </EdgeToolbar>,
    );
    expect(screen.queryByText("edge tools")).not.toBeInTheDocument();
  });

  it("positions below the anchor for Position.Bottom and above it by default", () => {
    const { rerender } = mount(
      <EdgeToolbar edgeId="e1" isVisible position={Position.Bottom} offset={20}>
        <span>edge tools</span>
      </EdgeToolbar>,
    );
    const below = screen.getByText("edge tools").parentElement!.style.transform;
    expect(below).toMatch(/translate\(-50%, 0\)$/);

    rerender(
      <ReactFlowProvider>
        <div style={{ width: 800, height: 600 }}>
          <ReactFlow nodes={nodes} edges={[edge()]}>
            <EdgeToolbar edgeId="e1" isVisible offset={20}>
              <span>edge tools</span>
            </EdgeToolbar>
          </ReactFlow>
        </div>
      </ReactFlowProvider>,
    );
    const above = screen.getByText("edge tools").parentElement!.style.transform;
    expect(above).toMatch(/translate\(-50%, -100%\)$/);
  });
});
