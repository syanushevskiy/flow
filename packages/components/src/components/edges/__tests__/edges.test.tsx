import { describe, expect, it } from "vitest";
import { render } from "@testing-library/react";
import { ReactFlowProvider, Position, type EdgeProps } from "@xyflow/react";
import type { ProgressWave } from "com.db.tws.xsight.flow.core";
import { AnimatedEdge } from "../animated-edge";
import { FailedEdge } from "../failed-edge";
import { RunningEdge } from "../running-edge";
import { SuccessEdge } from "../success-edge";
import { EdgeWave } from "../edge-wave";
import { ProgressWaveProvider } from "../../progress-wave-context";
import { FlowRenderPrefsProvider } from "../../flow-render-prefs-context";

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

/** A wave that crosses edge `e1` from 0.2 s to 0.7 s of a 2 s cycle. */
const waveOnE1: ProgressWave = {
  nodeWave: new Map(),
  edgeWave: new Map([["e1", { start: 0.2, duration: 0.5, cycle: 2 }]]),
  saturated: false,
};

function renderEdge(ui: React.ReactElement, wave?: ProgressWave) {
  const edge = <svg>{ui}</svg>;
  return render(
    <ReactFlowProvider>
      {wave ? <ProgressWaveProvider value={wave}>{edge}</ProgressWaveProvider> : edge}
    </ReactFlowProvider>,
  );
}

const streak = (container: HTMLElement) => container.querySelector("[data-wave-streak]");

describe("edge components", () => {
  it.each([
    ["AnimatedEdge", AnimatedEdge],
    ["FailedEdge", FailedEdge],
    ["RunningEdge", RunningEdge],
    ["SuccessEdge", SuccessEdge],
  ])("%s renders a path", (_name, Edge) => {
    const { container } = renderEdge(<Edge {...baseEdgeProps} />);
    expect(container.querySelector("path")).toBeInTheDocument();
  });

  it.each([
    ["AnimatedEdge", AnimatedEdge],
    ["FailedEdge", FailedEdge],
    ["RunningEdge", RunningEdge],
    ["SuccessEdge", SuccessEdge],
  ])("%s carries the progress wave when it sits on a running path", (_name, Edge) => {
    // Wave timing lives in `ProgressWaveContext`, keyed by edge id — never
    // on `data`. Every edge type renders it, so the wave is never skipped
    // on a stretch of the path because of what kind of edge that is.
    const { container } = renderEdge(<Edge {...baseEdgeProps} />, waveOnE1);
    expect(streak(container)).toHaveAttribute("data-wave-streak", "transit");
  });

  it.each([
    ["AnimatedEdge", AnimatedEdge],
    ["FailedEdge", FailedEdge],
    ["RunningEdge", RunningEdge],
    ["SuccessEdge", SuccessEdge],
  ])("%s renders no wave off the running path", (_name, Edge) => {
    const { container } = renderEdge(<Edge {...baseEdgeProps} />);
    expect(streak(container)).toBeNull();
  });

  it("draws the wave in the edge's own colour", () => {
    const success = renderEdge(<SuccessEdge {...baseEdgeProps} />, waveOnE1);
    const failed = renderEdge(<FailedEdge {...baseEdgeProps} />, waveOnE1);
    expect(streak(success.container)).toHaveAttribute("color", "var(--color-edge-success)");
    expect(streak(failed.container)).toHaveAttribute("color", "var(--color-edge-failed)");
  });

  it("draws the wave in the running colour on a plain dashed edge", () => {
    // A default edge has no status colour of its own.
    const { container } = renderEdge(<AnimatedEdge {...baseEdgeProps} />, waveOnE1);
    expect(streak(container)).toHaveAttribute("color", "var(--color-edge-running)");
  });

  it("keeps a failed edge red and thick against React Flow's own edge styles", () => {
    // React Flow's stylesheet sets stroke and stroke-width on the edge path
    // at the same specificity and loads later; without `!` the edge turns
    // into a thin grey line.
    const { container } = renderEdge(<FailedEdge {...baseEdgeProps} />);
    const classes = container.querySelector(".react-flow__edge-path")?.getAttribute("class") ?? "";
    expect(classes).toContain("stroke-[var(--color-edge-failed)]!");
    expect(classes).toContain("[stroke-width:2.5]!");
  });
});

describe("marching dashes", () => {
  // The edges whose dashes move. (A success edge is a solid, still line.)
  const DASHED = [
    ["AnimatedEdge", AnimatedEdge],
    ["FailedEdge", FailedEdge],
    ["RunningEdge", RunningEdge],
  ] as const;

  const classesOf = (container: HTMLElement): string =>
    container.querySelector("#e1")?.getAttribute("class") ?? "";

  const renderOn = (ui: React.ReactElement, cometAnimation: boolean, animationPaused = false) =>
    renderEdge(
      <FlowRenderPrefsProvider prefs={{ cometAnimation, animationPaused }}>
        {ui}
      </FlowRenderPrefsProvider>,
    );

  it.each(DASHED)("%s marches while the canvas is animating", (_name, Edge) => {
    const { container } = renderOn(<Edge {...baseEdgeProps} />, true);
    expect(classesOf(container)).toMatch(/animate-\[flow\w+Dash/);
  });

  it.each(DASHED)("%s holds still for a user who asks for reduced motion", (_name, Edge) => {
    // CSS, so it is the stylesheet that stills it: the class must be there.
    const { container } = renderOn(<Edge {...baseEdgeProps} />, true);
    expect(classesOf(container)).toContain("motion-reduce:animate-none");
  });

  it.each(DASHED)("%s holds still while the animation is switched off", (_name, Edge) => {
    const { container } = renderOn(<Edge {...baseEdgeProps} />, false);
    expect(classesOf(container)).not.toContain("animate-[");
  });

  it.each(DASHED)("%s holds still while a busy canvas has paused the animation", (_name, Edge) => {
    const { container } = renderOn(<Edge {...baseEdgeProps} />, true, true);
    expect(classesOf(container)).not.toContain("animate-[");
  });

  it("keeps a still edge dashed, so it still reads as what it is", () => {
    const plain = renderOn(<AnimatedEdge {...baseEdgeProps} />, false);
    const failed = renderOn(<FailedEdge {...baseEdgeProps} />, false);
    const running = renderOn(<RunningEdge {...baseEdgeProps} />, false);
    expect(classesOf(plain.container)).toContain("[stroke-dasharray:5_5]");
    expect(classesOf(failed.container)).toContain("[stroke-dasharray:8_4]");
    expect(running.container.querySelector("#e1")).toHaveAttribute("stroke-dasharray", "8 4");
  });
});

describe("EdgeWave", () => {
  const props = {
    edgeId: "e1",
    sourceX: 0,
    sourceY: 0,
    targetX: 100,
    targetY: 0,
    path: "M 0 0 L 100 0",
    color: "red",
    baseWidth: 2,
  };

  it("mirrors the edge's place on the wave path onto the streak, in seconds", () => {
    const { container } = renderEdge(<EdgeWave {...props} />, waveOnE1);
    const group = streak(container);
    expect(group).toHaveAttribute("data-wave-start", "0.200");
    expect(group).toHaveAttribute("data-wave-duration", "0.500");
    expect(group).toHaveAttribute("data-wave-cycle", "2.000");
  });

  it("draws the wave on the edge's own path", () => {
    const { container } = renderEdge(<EdgeWave {...props} />, waveOnE1);
    expect(container.querySelector("[data-wave-track]")).toHaveAttribute("d", "M 0 0 L 100 0");
  });

  it("renders nothing for an edge the wave does not touch", () => {
    const { container } = renderEdge(<EdgeWave {...props} edgeId="elsewhere" />, waveOnE1);
    expect(streak(container)).toBeNull();
  });

  it("renders nothing while the canvas animation is switched off", () => {
    const { container } = render(
      <FlowRenderPrefsProvider prefs={{ cometAnimation: false }}>
        <ProgressWaveProvider value={waveOnE1}>
          <svg>
            <EdgeWave {...props} />
          </svg>
        </ProgressWaveProvider>
      </FlowRenderPrefsProvider>,
    );
    expect(streak(container)).toBeNull();
  });
});
