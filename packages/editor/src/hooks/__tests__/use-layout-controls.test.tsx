import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, renderHook, waitFor } from "@testing-library/react";
import { ReactFlowProvider } from "@xyflow/react";
import type { ReactNode } from "react";
import { useLayoutControls } from "../use-layout-controls";
import { flowState, resetFlow } from "../../stores/flow.store";
import { resetLayoutStore } from "../../stores/layout.store";
import {
  resetUiPrefs,
  setRingType,
  setShowAppendix,
  toggleNodeAppendix,
} from "../../stores/ui-prefs.store";

const applyElkLayoutMock = vi.fn();
const fitViewMock = vi.fn();

vi.mock("com.db.tws.xsight.flow.core", async () => {
  const actual = await vi.importActual<typeof import("com.db.tws.xsight.flow.core")>(
    "com.db.tws.xsight.flow.core",
  );
  return {
    ...actual,
    applyElkLayout: (...args: unknown[]) => applyElkLayoutMock(...args),
  };
});

const updateNodeInternalsMock = vi.fn();

vi.mock("@xyflow/react", async () => {
  const actual = await vi.importActual<typeof import("@xyflow/react")>("@xyflow/react");
  return {
    ...actual,
    useReactFlow: () => ({ fitView: fitViewMock }),
    useUpdateNodeInternals: () => updateNodeInternalsMock,
  };
});

const wrapper = ({ children }: { children: ReactNode }) => (
  <ReactFlowProvider>{children}</ReactFlowProvider>
);

beforeEach(() => {
  resetFlow();
  resetLayoutStore();
  resetUiPrefs();
  applyElkLayoutMock.mockReset();
  fitViewMock.mockReset();
  updateNodeInternalsMock.mockReset();
});

afterEach(() => {
  vi.clearAllMocks();
});

describe("useLayoutControls", () => {
  it("defaults direction to horizontal", () => {
    const { result } = renderHook(() => useLayoutControls(), { wrapper });
    expect(result.current.direction).toBe("horizontal");
  });

  it("defaults nodeSpacing to MIN_NODE_SPACING (80)", () => {
    const { result } = renderHook(() => useLayoutControls(), { wrapper });
    expect(result.current.nodeSpacing).toBe(80);
  });

  it("re-runs ELK with new spacing when changed", async () => {
    applyElkLayoutMock.mockResolvedValue({ nodes: [], edgeRoutings: new Map() });
    flowState.nodes = [{ id: "a", type: "regular", position: { x: 0, y: 0 }, data: {} }];
    const { result } = renderHook(() => useLayoutControls(), { wrapper });
    await waitFor(() => expect(applyElkLayoutMock).toHaveBeenCalledTimes(1));
    await act(async () => {
      result.current.onNodeSpacingChange(160);
    });
    await waitFor(() => expect(applyElkLayoutMock).toHaveBeenCalledTimes(2));
    expect(result.current.nodeSpacing).toBe(160);
    expect(applyElkLayoutMock.mock.calls[1][3]).toMatchObject({ nodeSpacing: 160 });
  });

  it("runs ELK once when nodes first appear", async () => {
    applyElkLayoutMock.mockResolvedValue({
      nodes: [{ id: "a", type: "regular", position: { x: 10, y: 20 }, data: {} }],
      edgeRoutings: new Map(),
    });
    flowState.nodes = [{ id: "a", type: "regular", position: { x: 0, y: 0 }, data: {} }];
    renderHook(() => useLayoutControls(), { wrapper });
    await waitFor(() => expect(applyElkLayoutMock).toHaveBeenCalledTimes(1));
    const call = applyElkLayoutMock.mock.calls[0];
    expect(call[0]).toHaveLength(1);
    expect(call[0][0]).toMatchObject({ id: "a" });
    expect(call[2]).toBe("horizontal");
  });

  it("does not run ELK when there are no nodes", () => {
    renderHook(() => useLayoutControls(), { wrapper });
    expect(applyElkLayoutMock).not.toHaveBeenCalled();
  });

  it("re-runs ELK and updates direction when toggled", async () => {
    applyElkLayoutMock.mockResolvedValue({ nodes: [], edgeRoutings: new Map() });
    flowState.nodes = [{ id: "a", type: "regular", position: { x: 0, y: 0 }, data: {} }];
    const { result } = renderHook(() => useLayoutControls(), { wrapper });
    await waitFor(() => expect(applyElkLayoutMock).toHaveBeenCalledTimes(1));
    act(() => {
      result.current.onDirectionChange("vertical");
    });
    await waitFor(() => expect(applyElkLayoutMock).toHaveBeenCalledTimes(2));
    expect(result.current.direction).toBe("vertical");
    expect(applyElkLayoutMock.mock.calls[1][2]).toBe("vertical");
  });

  it("writes returned positions back to the store", async () => {
    applyElkLayoutMock.mockResolvedValue({
      nodes: [{ id: "a", type: "regular", position: { x: 42, y: 7 }, data: {} }],
      edgeRoutings: new Map(),
    });
    flowState.nodes = [{ id: "a", type: "regular", position: { x: 0, y: 0 }, data: {} }];
    renderHook(() => useLayoutControls(), { wrapper });
    await waitFor(() =>
      expect(flowState.nodes.find((n) => n.id === "a")?.position).toEqual({ x: 42, y: 7 }),
    );
  });

  it("fits the view and calls updateNodeInternals after a direction change settles", async () => {
    applyElkLayoutMock.mockResolvedValue({ nodes: [], edgeRoutings: new Map() });
    flowState.nodes = [{ id: "a", type: "regular", position: { x: 0, y: 0 }, data: {} }];
    const { result } = renderHook(() => useLayoutControls(), { wrapper });
    await waitFor(() => expect(applyElkLayoutMock).toHaveBeenCalledTimes(1));
    fitViewMock.mockReset();
    updateNodeInternalsMock.mockReset();
    act(() => {
      result.current.onDirectionChange("vertical");
    });
    // fitView is deferred via two rAFs so React Flow has measured the new
    // geometry before we read its bounds. Wait for it to fire.
    await waitFor(() => expect(fitViewMock).toHaveBeenCalledTimes(1));
    expect(fitViewMock.mock.calls[0][0]).toMatchObject({ padding: 0.2 });
    // Handle positions are re-measured so edges route to top/bottom.
    expect(updateNodeInternalsMock).toHaveBeenCalled();
    expect(updateNodeInternalsMock.mock.calls[0][0]).toEqual(["a"]);
  });

  it("does NOT call updateNodeInternals or fitView when only spacing changes", async () => {
    applyElkLayoutMock.mockResolvedValue({ nodes: [], edgeRoutings: new Map() });
    flowState.nodes = [{ id: "a", type: "regular", position: { x: 0, y: 0 }, data: {} }];
    const { result } = renderHook(() => useLayoutControls(), { wrapper });
    await waitFor(() => expect(applyElkLayoutMock).toHaveBeenCalledTimes(1));
    fitViewMock.mockReset();
    updateNodeInternalsMock.mockReset();
    act(() => {
      result.current.onNodeSpacingChange(160);
    });
    await waitFor(() => expect(applyElkLayoutMock).toHaveBeenCalledTimes(2));
    // Spacing only repositions; handle sides are unchanged.
    await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => r(null))));
    expect(updateNodeInternalsMock).not.toHaveBeenCalled();
    expect(fitViewMock).not.toHaveBeenCalled();
  });

  it("does NOT fit view on the initial auto-layout (ReactFlow's fitView prop handles it)", async () => {
    applyElkLayoutMock.mockResolvedValue({ nodes: [], edgeRoutings: new Map() });
    flowState.nodes = [{ id: "a", type: "regular", position: { x: 0, y: 0 }, data: {} }];
    renderHook(() => useLayoutControls(), { wrapper });
    await waitFor(() => expect(applyElkLayoutMock).toHaveBeenCalledTimes(1));
    // Wait two animation frames to confirm fitView still isn't scheduled.
    await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => r(null))));
    expect(fitViewMock).not.toHaveBeenCalled();
  });

  describe("edgeRouting", () => {
    it("defaults edgeRouting to ORTHOGONAL", () => {
      const { result } = renderHook(() => useLayoutControls(), { wrapper });
      expect(result.current.edgeRouting).toBe("ORTHOGONAL");
    });

    it("re-runs ELK with new edge routing when changed", async () => {
      applyElkLayoutMock.mockResolvedValue({ nodes: [], edgeRoutings: new Map() });
      flowState.nodes = [{ id: "a", type: "regular", position: { x: 0, y: 0 }, data: {} }];
      const { result } = renderHook(() => useLayoutControls(), { wrapper });
      await waitFor(() => expect(applyElkLayoutMock).toHaveBeenCalledTimes(1));
      await act(async () => {
        result.current.onEdgeRoutingChange("SPLINES");
      });
      await waitFor(() => expect(applyElkLayoutMock).toHaveBeenCalledTimes(2));
      expect(result.current.edgeRouting).toBe("SPLINES");
      expect(applyElkLayoutMock.mock.calls[1][3]).toMatchObject({ edgeRouting: "SPLINES" });
    });

    it("writes returned edge routings onto FlowEdge.data.routing", async () => {
      applyElkLayoutMock.mockResolvedValue({
        nodes: [],
        edgeRoutings: new Map([
          [
            "e1",
            {
              mode: "ORTHOGONAL",
              sections: [
                {
                  startPoint: { x: 0, y: 0 },
                  endPoint: { x: 100, y: 0 },
                  bendPoints: [{ x: 50, y: 20 }],
                },
              ],
            },
          ],
        ]),
      });
      flowState.nodes = [
        { id: "a", type: "regular", position: { x: 0, y: 0 }, data: {} },
        { id: "b", type: "regular", position: { x: 0, y: 0 }, data: {} },
      ];
      flowState.edges = [{ id: "e1", source: "a", target: "b" }];
      renderHook(() => useLayoutControls(), { wrapper });
      await waitFor(() => {
        const e = flowState.edges.find((x) => x.id === "e1");
        expect((e?.data as { routing?: unknown } | undefined)?.routing).toBeDefined();
      });
    });
  });

  describe("ring-aware layout", () => {
    it("inflates ALL ring-bearing nodes under the default global ringType (outer); plain nodes stay uninflated", async () => {
      applyElkLayoutMock.mockResolvedValue({ nodes: [], edgeRoutings: new Map() });
      flowState.nodes = [
        // Ring style is global — both "running" and "running-inset" inflate
        // when the global is outer (the default).
        { id: "running", type: "running", position: { x: 0, y: 0 }, data: {} },
        { id: "running-inset", type: "running-inset", position: { x: 0, y: 0 }, data: {} },
        // No-ring node never inflates.
        { id: "plain", type: "regular", position: { x: 0, y: 0 }, data: {} },
      ];
      renderHook(() => useLayoutControls(), { wrapper });
      await waitFor(() => expect(applyElkLayoutMock).toHaveBeenCalledTimes(1));
      const widthOverrides = applyElkLayoutMock.mock.calls[0][3]?.nodeWidthOverrides as Map<
        string,
        number
      >;
      const heightOverrides = applyElkLayoutMock.mock.calls[0][3]?.nodeHeightOverrides as Map<
        string,
        number
      >;
      expect(widthOverrides.get("running")).toBeGreaterThan(0);
      expect(heightOverrides.get("running")).toBeGreaterThan(0);
      expect(widthOverrides.get("running-inset")).toBeGreaterThan(0);
      expect(widthOverrides.has("plain")).toBe(false);
    });

    it("when the global ringType is inset, no ring-bearing node inflates", async () => {
      applyElkLayoutMock.mockResolvedValue({ nodes: [], edgeRoutings: new Map() });
      flowState.nodes = [
        { id: "a", type: "running", position: { x: 0, y: 0 }, data: {} },
        { id: "b", type: "running-inset", position: { x: 0, y: 0 }, data: {} },
      ];
      setRingType("inset");
      renderHook(() => useLayoutControls(), { wrapper });
      await waitFor(() => expect(applyElkLayoutMock).toHaveBeenCalledTimes(1));
      const widthOverrides = applyElkLayoutMock.mock.calls[0][3]?.nodeWidthOverrides as Map<
        string,
        number
      >;
      expect(widthOverrides.has("a")).toBe(false);
      expect(widthOverrides.has("b")).toBe(false);
    });

    it("exposes onRingTypeChange that writes through to the ui-prefs store", async () => {
      applyElkLayoutMock.mockResolvedValue({ nodes: [], edgeRoutings: new Map() });
      flowState.nodes = [{ id: "a", type: "running", position: { x: 0, y: 0 }, data: {} }];
      const { result } = renderHook(() => useLayoutControls(), { wrapper });
      await waitFor(() => expect(applyElkLayoutMock).toHaveBeenCalledTimes(1));
      expect(result.current.ringType).toBe(null);
      act(() => {
        result.current.onRingTypeChange("inset");
      });
      await waitFor(() => expect(result.current.ringType).toBe("inset"));
    });

    it("re-runs ELK when the global ring-type override flips", async () => {
      applyElkLayoutMock.mockResolvedValue({ nodes: [], edgeRoutings: new Map() });
      flowState.nodes = [{ id: "a", type: "running", position: { x: 0, y: 0 }, data: {} }];
      renderHook(() => useLayoutControls(), { wrapper });
      await waitFor(() => expect(applyElkLayoutMock).toHaveBeenCalledTimes(1));
      act(() => setRingType("inset"));
      await waitFor(() => expect(applyElkLayoutMock).toHaveBeenCalledTimes(2));
      // After flipping the override to inset, the outer-ring inflation
      // disappears for the previously-outer node.
      const widthOverrides = applyElkLayoutMock.mock.calls[1][3]?.nodeWidthOverrides as Map<
        string,
        number
      >;
      expect(widthOverrides.has("a")).toBe(false);
    });
  });

  describe("appendix inflation", () => {
    it("reserves ELK space for nodes with appendix entries so siblings don't collide", async () => {
      applyElkLayoutMock.mockResolvedValue({ nodes: [], edgeRoutings: new Map() });
      flowState.nodes = [
        {
          id: "a",
          type: "regular",
          position: { x: 0, y: 0 },
          data: { sql: { label: "SQL", value: "SELECT 1", type: "pre" } },
        },
        { id: "b", type: "regular", position: { x: 0, y: 0 }, data: {} },
      ];
      renderHook(() => useLayoutControls(), { wrapper });
      await waitFor(() => expect(applyElkLayoutMock).toHaveBeenCalledTimes(1));
      const heightOverrides = applyElkLayoutMock.mock.calls[0][3]?.nodeHeightOverrides as Map<
        string,
        number
      >;
      expect(heightOverrides.get("a")).toBeGreaterThan(0);
      expect(heightOverrides.has("b")).toBe(false);
    });

    it("sums ring inflation and appendix inflation for an outer-ring node with appendix", async () => {
      applyElkLayoutMock.mockResolvedValue({ nodes: [], edgeRoutings: new Map() });
      flowState.nodes = [
        // outer-ring + appendix entries
        {
          id: "both",
          type: "running",
          position: { x: 0, y: 0 },
          data: { sql: { label: "SQL", value: "SELECT 1", type: "pre" } },
        },
        // outer-ring without appendix
        { id: "ring", type: "running", position: { x: 0, y: 0 }, data: {} },
      ];
      renderHook(() => useLayoutControls(), { wrapper });
      await waitFor(() => expect(applyElkLayoutMock).toHaveBeenCalledTimes(1));
      const heightOverrides = applyElkLayoutMock.mock.calls[0][3]?.nodeHeightOverrides as Map<
        string,
        number
      >;
      expect(heightOverrides.get("both")).toBeGreaterThan(heightOverrides.get("ring")!);
    });

    it("does NOT re-run ELK on global appendix toggle (visibility is presentational)", async () => {
      applyElkLayoutMock.mockResolvedValue({ nodes: [], edgeRoutings: new Map() });
      flowState.nodes = [
        {
          id: "a",
          type: "regular",
          position: { x: 0, y: 0 },
          data: { sql: { label: "SQL", value: "SELECT 1", type: "pre" } },
        },
      ];
      renderHook(() => useLayoutControls(), { wrapper });
      await waitFor(() => expect(applyElkLayoutMock).toHaveBeenCalledTimes(1));
      act(() => setShowAppendix(true));
      // Wait a few animation frames to confirm no re-run sneaks in.
      await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => r(null))));
      expect(applyElkLayoutMock).toHaveBeenCalledTimes(1);
    });

    it("does NOT re-run ELK on per-node appendix toggle", async () => {
      applyElkLayoutMock.mockResolvedValue({ nodes: [], edgeRoutings: new Map() });
      flowState.nodes = [
        {
          id: "a",
          type: "regular",
          position: { x: 0, y: 0 },
          data: { id: { label: "ID", value: "x", type: "text" } },
        },
      ];
      renderHook(() => useLayoutControls(), { wrapper });
      await waitFor(() => expect(applyElkLayoutMock).toHaveBeenCalledTimes(1));
      act(() => toggleNodeAppendix("a"));
      await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => r(null))));
      expect(applyElkLayoutMock).toHaveBeenCalledTimes(1);
    });

    it("does NOT call fitView on appendix toggle", async () => {
      applyElkLayoutMock.mockResolvedValue({ nodes: [], edgeRoutings: new Map() });
      flowState.nodes = [
        {
          id: "a",
          type: "regular",
          position: { x: 0, y: 0 },
          data: { id: { label: "ID", value: "x", type: "text" } },
        },
      ];
      renderHook(() => useLayoutControls(), { wrapper });
      await waitFor(() => expect(applyElkLayoutMock).toHaveBeenCalledTimes(1));
      fitViewMock.mockReset();
      updateNodeInternalsMock.mockReset();
      act(() => setShowAppendix(true));
      act(() => toggleNodeAppendix("a"));
      await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => r(null))));
      expect(fitViewMock).not.toHaveBeenCalled();
      expect(updateNodeInternalsMock).not.toHaveBeenCalled();
    });
  });
});
