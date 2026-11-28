import { beforeEach, describe, expect, it } from "vitest";
import { act, renderHook } from "@testing-library/react";
import type { FixedLayoutNode, FlowEdge } from "com.db.tws.xsight.flow.api";
import { EMPTY_PROGRESS_WAVE } from "com.db.tws.xsight.flow.core";
import { useProgressWave } from "../use-progress-wave";
import { flowState, resetFlow } from "../../stores/flow.store";
import { resetEditor } from "../../stores/reset-editor";
import { executionState } from "../../stores/execution.store";
import { setDirection } from "../../stores/layout.store";
import { setRingType } from "../../stores/ui-prefs.store";

const node = (id: string, type: string): FixedLayoutNode => ({
  id,
  type,
  title: id,
  position: { x: 0, y: 0 },
  data: {},
});

const edge = (id: string, source: string, target: string): FlowEdge => ({ id, source, target });

/** start → done (success) → run (running) */
function loadRunningFlow(): void {
  flowState.nodes = [node("start", "initiation"), node("done", "success"), node("run", "running")];
  flowState.edges = [edge("e1", "start", "done"), edge("e2", "done", "run")];
}

/** The same shape with nothing authored as running — only an overlay can start the wave. */
function loadIdleFlow(): void {
  flowState.nodes = [node("start", "initiation"), node("work", "regular"), node("next", "regular")];
  flowState.edges = [edge("e1", "start", "work"), edge("e2", "work", "next")];
}

/** Applies a store change and lets valtio flush it into React (it notifies on a microtask). */
const change = (mutate: () => void): Promise<void> =>
  act(async () => {
    mutate();
    await Promise.resolve();
  });

/** Renders the hook and counts renders, so "nothing changed" cannot pass by not re-rendering. */
function renderWave() {
  let renders = 0;
  const hook = renderHook(() => {
    renders += 1;
    return useProgressWave();
  });
  return { result: hook.result, renderCount: () => renders };
}

beforeEach(() => {
  resetFlow();
  resetEditor();
});

describe("useProgressWave", () => {
  it("returns the empty wave while nothing is running", () => {
    loadIdleFlow();
    const { result } = renderWave();
    expect(result.current).toBe(EMPTY_PROGRESS_WAVE);
  });

  it("derives the wave along the path to an authored running node", () => {
    loadRunningFlow();
    const { result } = renderWave();
    expect([...result.current.edgeWave.keys()]).toEqual(["e1", "e2"]);
    expect([...result.current.nodeWave.keys()].sort()).toEqual(["done", "run"]);
  });

  describe("keeps handing out the same object while the wave is unchanged", () => {
    it.each<[string, () => void]>([
      [
        "a node is selected",
        () => {
          flowState.nodes = flowState.nodes.map((n) =>
            n.id === "done" ? ({ ...n, selected: true } as FixedLayoutNode) : n,
          );
        },
      ],
      [
        "a node is dragged",
        () => {
          flowState.nodes = flowState.nodes.map((n) =>
            n.id === "done" ? { ...n, position: { x: 420, y: 77 } } : n,
          );
        },
      ],
      [
        "an edge is selected",
        () => {
          flowState.edges = flowState.edges.map((e) => ({ ...e, selected: true }) as FlowEdge);
        },
      ],
      [
        "a node gets a status that draws no ring",
        () => {
          flowState.nodes = flowState.nodes.map((n) =>
            n.id === "start" ? { ...n, status: "queued" } : n,
          );
        },
      ],
      [
        "a node the wave only starts from is measured (the wave does not travel through it)",
        () => {
          flowState.nodes = flowState.nodes.map((n) =>
            n.id === "start"
              ? ({ ...n, measured: { width: 240, height: 180 } } as FixedLayoutNode)
              : n,
          );
        },
      ],
    ])("when %s", async (_what, mutate) => {
      loadRunningFlow();
      const { result } = renderWave();
      const before = result.current;

      await change(mutate);

      expect(result.current).toBe(before);
    });

    it.each<[string, () => void]>([
      [
        // A horizontal crossing runs over the top of the ring: the same
        // distance however tall the node is.
        "a ring the wave crosses is measured taller in a horizontal layout",
        () => {
          flowState.nodes = flowState.nodes.map((n) =>
            n.id === "done"
              ? ({ ...n, measured: { width: 240, height: 180 } } as FixedLayoutNode)
              : n,
          );
        },
      ],
    ])("even though the hook re-derives, when %s", async (_what, mutate) => {
      loadRunningFlow();
      const { result, renderCount } = renderWave();
      const before = result.current;
      const rendersBefore = renderCount();

      await change(mutate);

      // The hook did run again and derived an equal wave — and still
      // returned the very same object, so its consumers do not re-render.
      expect(renderCount()).toBeGreaterThan(rendersBefore);
      expect(result.current).toBe(before);
    });
  });

  describe("hands out a new wave when the wave really changes", () => {
    it("when an edge is added to the path", async () => {
      loadRunningFlow();
      const { result } = renderWave();
      const before = result.current;

      await change(() => {
        flowState.nodes = [node("first", "initiation"), ...flowState.nodes];
        flowState.edges = [edge("e0", "first", "start"), ...flowState.edges];
      });

      expect(result.current).not.toBe(before);
      expect(result.current.edgeWave.has("e0")).toBe(true);
    });

    it("when a ring-bearing node is measured at a different height", async () => {
      // In a vertical layout a ring is crossed down its side, so a taller
      // node is a longer way round and takes the wave longer.
      loadRunningFlow();
      setDirection("vertical");
      const { result } = renderWave();
      const crossingTime = () => result.current.nodeWave.get("done")!.duration;
      const measureDone = (height: number) =>
        change(() => {
          flowState.nodes = flowState.nodes.map((n) =>
            n.id === "done" ? ({ ...n, measured: { width: 240, height } } as FixedLayoutNode) : n,
          );
        });

      await measureDone(100);
      const short = crossingTime();
      await measureDone(300);

      expect(crossingTime()).toBeGreaterThan(short);
    });

    it("when the layout direction changes the route across a ring", async () => {
      loadRunningFlow();
      // Taller than the layout's default, as real nodes are: the way over
      // the top is then shorter than the way down the side.
      flowState.nodes = flowState.nodes.map((n) =>
        n.id === "done" ? ({ ...n, measured: { width: 240, height: 120 } } as FixedLayoutNode) : n,
      );
      const { result } = renderWave();
      const before = result.current;

      await change(() => setDirection("vertical"));

      expect(result.current).not.toBe(before);
    });

    it("when the ring style changes the length of the rings", async () => {
      loadRunningFlow();
      setRingType("inset");
      const { result } = renderWave();
      const before = result.current;

      await change(() => setRingType("outer"));

      expect(result.current).not.toBe(before);
    });
  });

  describe("follows a live run", () => {
    it("anchors on a node the execution overlay marks as running", async () => {
      loadIdleFlow();
      const { result } = renderWave();
      expect(result.current).toBe(EMPTY_PROGRESS_WAVE);

      await change(() => {
        executionState.nodes = { work: { counts: [{ status: "running", count: 2 }] } };
      });

      expect(result.current.nodeWave.has("work")).toBe(true);
      expect(result.current.edgeWave.has("e1")).toBe(true);
      expect(result.current.edgeWave.has("e2")).toBe(false);
    });

    it("moves on with the run and stops when it ends", async () => {
      loadIdleFlow();
      const { result } = renderWave();

      await change(() => {
        executionState.nodes = { work: { status: "success" }, next: { status: "running" } };
      });
      expect([...result.current.edgeWave.keys()]).toEqual(["e1", "e2"]);

      await change(() => {
        executionState.nodes = { work: { status: "success" }, next: { status: "success" } };
      });
      expect(result.current).toBe(EMPTY_PROGRESS_WAVE);
    });

    it("narrows the wave to the edges a focused context traversed", async () => {
      // Two ways into `run`; without focus the first edge wins.
      flowState.nodes = [node("a", "regular"), node("b", "regular"), node("run", "running")];
      flowState.edges = [edge("via-a", "a", "run"), edge("via-b", "b", "run")];
      const { result } = renderWave();
      expect([...result.current.edgeWave.keys()]).toEqual(["via-a"]);

      await change(() => {
        executionState.focus = { contextId: "ctx-1", label: "Ctx 1", traversedEdgeIds: ["via-b"] };
      });

      expect([...result.current.edgeWave.keys()]).toEqual(["via-b"]);
    });
  });
});
