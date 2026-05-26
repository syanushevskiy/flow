import { describe, expect, it } from "vitest";
import { render } from "@testing-library/react";
import { ReactFlowProvider, Position, type EdgeProps } from "@xyflow/react";
import type { RingWaveData } from "com.db.tws.xsight.flow.api";
import { AnimatedEdge } from "../animated-edge";
import { FailedEdge } from "../failed-edge";
import { RunningEdge } from "../running-edge";
import { SuccessEdge } from "../success-edge";
import { WaveDot } from "../wave-dot";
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
  selected: false,
  animated: false,
  data: undefined,
} as unknown as EdgeProps;

function renderEdge(ui: React.ReactElement) {
  return render(
    <ReactFlowProvider>
      <svg>{ui}</svg>
    </ReactFlowProvider>,
  );
}

describe("edge components", () => {
  it("AnimatedEdge renders a path", () => {
    const { container } = renderEdge(<AnimatedEdge {...baseEdgeProps} />);
    expect(container.querySelector("path")).toBeInTheDocument();
  });

  it("FailedEdge renders a path", () => {
    const { container } = renderEdge(<FailedEdge {...baseEdgeProps} />);
    expect(container.querySelector("path")).toBeInTheDocument();
  });

  it("RunningEdge renders a path", () => {
    const { container } = renderEdge(<RunningEdge {...baseEdgeProps} />);
    expect(container.querySelector("path")).toBeInTheDocument();
  });

  it("SuccessEdge renders a path", () => {
    const { container } = renderEdge(<SuccessEdge {...baseEdgeProps} />);
    expect(container.querySelector("path")).toBeInTheDocument();
  });

  it("RunningEdge renders wave circles when the edge sits on the progress wave", () => {
    // Wave timing now lives in `ProgressWaveContext`, keyed by edge id —
    // never on `data`. The edge under test (`e1`) registers a timing
    // entry; the renderer reads from context and emits the comet circles.
    const wave: RingWaveData = { offset: 0.1, segment: 0.25, cycle: 2 };
    const progressWave = {
      nodeWave: new Map(),
      edgeWave: new Map([["e1", wave]]),
    };
    const { container } = render(
      <ReactFlowProvider>
        <ProgressWaveProvider value={progressWave}>
          <svg>
            <RunningEdge {...baseEdgeProps} />
          </svg>
        </ProgressWaveProvider>
      </ReactFlowProvider>,
    );
    expect(container.querySelectorAll("circle").length).toBeGreaterThan(0);
  });

  it("RunningEdge does not render a wave when the edge is off the progress path", () => {
    const { container } = renderEdge(<RunningEdge {...baseEdgeProps} />);
    expect(container.querySelectorAll("circle").length).toBe(0);
  });
});

describe("WaveDot", () => {
  it("renders circles via dangerouslySetInnerHTML", () => {
    const { container } = render(
      <svg>
        <WaveDot path="M 0 0 L 100 100" waveOffset={0.1} waveSegment={0.3} waveCycle={2} />
      </svg>,
    );
    expect(container.querySelectorAll("circle").length).toBeGreaterThan(0);
  });
});
