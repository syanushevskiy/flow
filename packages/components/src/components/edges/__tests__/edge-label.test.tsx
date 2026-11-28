import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { ReactFlowProvider, Position, type EdgeProps } from "@xyflow/react";

// `EdgeLabelRenderer` portals into a DOM node that only exists inside a fully
// mounted `<ReactFlow>` (it returns null otherwise). Stub it with a
// pass-through so the label renders inline and we can assert its content in
// jsdom; the real on-canvas placement is covered by the e2e suite.
vi.mock("@xyflow/react", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@xyflow/react")>();
  return {
    ...actual,
    EdgeLabelRenderer: ({ children }: { children: React.ReactNode }) => <>{children}</>,
  };
});

import { EdgeLabel } from "../edge-label";
import { AnimatedEdge } from "../animated-edge";
import { SuccessEdge } from "../success-edge";
import { RunningEdge } from "../running-edge";
import { FailedEdge } from "../failed-edge";
import { ProgressWaveProvider } from "../../progress-wave-context";

const baseEdgeProps = {
  id: "e1",
  sourceX: 0,
  sourceY: 0,
  targetX: 100,
  targetY: 100,
  sourcePosition: Position.Right,
  targetPosition: Position.Left,
  source: "a",
  target: "b",
  data: undefined,
} as unknown as EdgeProps;

const wrap = (ui: React.ReactElement) =>
  render(
    <ReactFlowProvider>
      <svg>{ui}</svg>
    </ReactFlowProvider>,
  );

describe("EdgeLabel", () => {
  it("renders the label text with an accessible name", () => {
    wrap(<EdgeLabel id="e1" label="Approve" x={10} y={20} />);
    expect(screen.getByText("Approve")).toBeInTheDocument();
    // aria-label so a screen reader / non-technical QA can target it
    expect(screen.getByLabelText("Approve")).toBeInTheDocument();
  });

  it("renders nothing for an empty or missing label", () => {
    wrap(<EdgeLabel id="e1" label="" x={0} y={0} />);
    expect(screen.queryByTestId("edge-label")).toBeNull();
    wrap(<EdgeLabel id="e1" x={0} y={0} />);
    expect(screen.queryByTestId("edge-label")).toBeNull();
  });
});

describe("edge types render their label", () => {
  it.each([
    ["AnimatedEdge", AnimatedEdge],
    ["SuccessEdge", SuccessEdge],
    ["RunningEdge", RunningEdge],
    ["FailedEdge", FailedEdge],
  ])("%s shows its label", (_name, Edge) => {
    wrap(<Edge {...baseEdgeProps} label="Approve" />);
    expect(screen.getByText("Approve")).toBeInTheDocument();
  });

  it("renders no label chip when the edge has none", () => {
    wrap(<AnimatedEdge {...baseEdgeProps} />);
    expect(screen.queryByTestId("edge-label")).toBeNull();
  });

  it.each([
    ["AnimatedEdge", AnimatedEdge],
    ["SuccessEdge", SuccessEdge],
  ])("%s dims its portalled label with the edge (focus mode)", (_name, Edge) => {
    // The label lives outside the SVG via EdgeLabelRenderer, so the edge's
    // dimmed <g> wrapper can't reach it — it must carry data-dimmed itself.
    wrap(<Edge {...baseEdgeProps} data={{ dimmed: true }} label="Approve" />);
    const pill = screen.getByTestId("edge-label");
    expect(pill).toHaveAttribute("data-dimmed");
    // `.getAttribute` not `.className`: the pass-through mock leaves the pill
    // inside the SVG tree, where `className` is an SVGAnimatedString.
    expect(pill.getAttribute("class")).toContain("opacity-25");
  });

  it("an undimmed edge label carries no data-dimmed", () => {
    wrap(<AnimatedEdge {...baseEdgeProps} label="Approve" />);
    expect(screen.getByTestId("edge-label")).not.toHaveAttribute("data-dimmed");
  });

  it("renders both the progress wave and the label on a running edge", () => {
    const progressWave = {
      nodeWave: new Map(),
      edgeWave: new Map([["e1", { start: 0.2, duration: 0.5, cycle: 2 }]]),
      saturated: false,
    };
    const { container } = render(
      <ReactFlowProvider>
        <ProgressWaveProvider value={progressWave}>
          <svg>
            <RunningEdge {...baseEdgeProps} label="Live" />
          </svg>
        </ProgressWaveProvider>
      </ReactFlowProvider>,
    );
    expect(screen.getByText("Live")).toBeInTheDocument();
    expect(container.querySelector("[data-wave-streak]")).toBeInTheDocument();
  });
});
