import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, renderHook, waitFor } from "@testing-library/react";
import { ReactFlowProvider } from "@xyflow/react";
import type { ReactNode } from "react";
import { useLayoutControls } from "../use-layout-controls";
import { flowState, resetFlow } from "../../stores/flow.store";
import { resetLayoutStore } from "../../stores/layout.store";
import { resetUiPrefs, setShowAppendix, toggleNodeAppendix } from "../../stores/ui-prefs.store";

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
    applyElkLayoutMock.mockResolvedValue([]);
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
    applyElkLayoutMock.mockResolvedValue([
      { id: "a", type: "regular", position: { x: 10, y: 20 }, data: {} },
    ]);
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
    applyElkLayoutMock.mockResolvedValue([]);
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
    applyElkLayoutMock.mockResolvedValue([
      { id: "a", type: "regular", position: { x: 42, y: 7 }, data: {} },
    ]);
    flowState.nodes = [{ id: "a", type: "regular", position: { x: 0, y: 0 }, data: {} }];
    renderHook(() => useLayoutControls(), { wrapper });
    await waitFor(() =>
      expect(flowState.nodes.find((n) => n.id === "a")?.position).toEqual({ x: 42, y: 7 }),
    );
  });

  it("fits the view and calls updateNodeInternals after a direction change settles", async () => {
    applyElkLayoutMock.mockResolvedValue([]);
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
    applyElkLayoutMock.mockResolvedValue([]);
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
    applyElkLayoutMock.mockResolvedValue([]);
    flowState.nodes = [{ id: "a", type: "regular", position: { x: 0, y: 0 }, data: {} }];
    renderHook(() => useLayoutControls(), { wrapper });
    await waitFor(() => expect(applyElkLayoutMock).toHaveBeenCalledTimes(1));
    // Wait two animation frames to confirm fitView still isn't scheduled.
    await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => r(null))));
    expect(fitViewMock).not.toHaveBeenCalled();
  });

  describe("appendix-aware layout (pre-reserved policy)", () => {
    it("reserves space for nodes with appendix entries on initial load", async () => {
      applyElkLayoutMock.mockResolvedValue([]);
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
      const overrides = applyElkLayoutMock.mock.calls[0][3]?.nodeHeightOverrides as Map<
        string,
        number
      >;
      // Node "a" (has entry) is in the map; node "b" (no entries) is not.
      expect(overrides.get("a")).toBeGreaterThan(0);
      expect(overrides.has("b")).toBe(false);
    });

    it("does NOT re-run ELK on global appendix toggle (visibility is presentational)", async () => {
      applyElkLayoutMock.mockResolvedValue([]);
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
      applyElkLayoutMock.mockResolvedValue([]);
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
      applyElkLayoutMock.mockResolvedValue([]);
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
