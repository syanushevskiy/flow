import { memo } from "react";
import { describe, expect, it } from "vitest";
import { render, renderHook } from "@testing-library/react";
import { Position } from "@xyflow/react";
import type { ReactNode } from "react";
import type { ProgressWave } from "com.db.tws.xsight.flow.core";
import { FlowRenderPrefsProvider, type FlowRenderPrefs } from "../../../flow-render-prefs-context";
import { ProgressWaveProvider } from "../../../progress-wave-context";
import { useStatusEdge } from "../use-status-edge";

const edge = {
  sourceX: 0,
  sourceY: 0,
  sourcePosition: Position.Right,
  targetX: 100,
  targetY: 0,
  targetPosition: Position.Left,
};

const withPrefs =
  (prefs: FlowRenderPrefs) =>
  ({ children }: { children: ReactNode }) => (
    <FlowRenderPrefsProvider prefs={prefs}>{children}</FlowRenderPrefsProvider>
  );

/** A wave on some path — what a tick of a live run hands the canvas. */
const waveAt = (start: number): ProgressWave => ({
  nodeWave: new Map([["n", { start, duration: 1, cycle: 4 }]]),
  edgeWave: new Map([["e", { start, duration: 1, cycle: 4 }]]),
  saturated: false,
});

describe("useStatusEdge", () => {
  it("gives the edge its path and where its label goes", () => {
    const { result } = renderHook(() => useStatusEdge(edge));
    expect(result.current.edgePath.startsWith("M")).toBe(true);
    expect(result.current.labelX).toBeCloseTo(50, 0);
  });

  it("lets the dashes march while the canvas is animating", () => {
    const { result } = renderHook(() => useStatusEdge(edge), {
      wrapper: withPrefs({ cometAnimation: true }),
    });
    expect(result.current.animated).toBe(true);
  });

  it("holds the dashes still with the animation switched off", () => {
    const { result } = renderHook(() => useStatusEdge(edge), {
      wrapper: withPrefs({ cometAnimation: false }),
    });
    expect(result.current.animated).toBe(false);
  });

  it("holds the dashes still while a busy canvas has paused the animation", () => {
    const { result } = renderHook(() => useStatusEdge(edge), {
      wrapper: withPrefs({ cometAnimation: true, animationPaused: true }),
    });
    expect(result.current.animated).toBe(false);
  });

  it("does not re-render the edge when the wave changes", () => {
    // A live run changes the wave on every tick. Every edge on the canvas
    // uses this hook; none of them may re-render — and rebuild its path —
    // for a wave that is somewhere else.
    let renders = 0;
    const Edge = memo(function Edge() {
      renders += 1;
      useStatusEdge(edge);
      return null;
    });
    const under = (wave: ProgressWave) => (
      <ProgressWaveProvider value={wave}>
        <Edge />
      </ProgressWaveProvider>
    );
    const { rerender } = render(under(waveAt(0)));

    rerender(under(waveAt(1)));
    rerender(under({ ...waveAt(2), saturated: true }));

    expect(renders).toBe(1);
  });
});
