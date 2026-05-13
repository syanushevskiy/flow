import { beforeEach, describe, expect, it, vi } from "vitest";
import { act, renderHook } from "@testing-library/react";
import { ReactFlowProvider } from "@xyflow/react";
import type { ReactNode } from "react";
import { usePreventNodeCollision } from "../use-prevent-node-collision";
import { flowState, resetFlow } from "../../stores/flow.store";

const intersecting: { current: { id: string }[] } = { current: [] };

vi.mock("@xyflow/react", async () => {
  const actual = await vi.importActual<typeof import("@xyflow/react")>("@xyflow/react");
  return {
    ...actual,
    useReactFlow: () => ({
      getIntersectingNodes: () => intersecting.current,
    }),
  };
});

const wrapper = ({ children }: { children: ReactNode }) => (
  <ReactFlowProvider>{children}</ReactFlowProvider>
);

beforeEach(() => {
  resetFlow();
  intersecting.current = [];
  flowState.nodes = [
    { id: "n1", type: "regular", position: { x: 0, y: 0 }, data: {} },
    { id: "n2", type: "regular", position: { x: 200, y: 0 }, data: {} },
  ];
});

describe("usePreventNodeCollision", () => {
  it("persists the new position when there is no intersection", () => {
    const { result } = renderHook(() => usePreventNodeCollision(), { wrapper });
    const node = { id: "n1", position: { x: 0, y: 0 } } as never;
    act(() => result.current.onNodeDragStart({} as never, node));
    const moved = { id: "n1", position: { x: 500, y: 500 } } as never;
    // Simulate React Flow already wrote the new position into the store
    flowState.nodes = flowState.nodes.map((n) =>
      n.id === "n1" ? { ...n, position: { x: 500, y: 500 } } : n,
    );
    act(() => result.current.onNodeDragStop({} as never, moved));
    expect(flowState.nodes.find((n) => n.id === "n1")?.position).toEqual({ x: 500, y: 500 });
  });

  it("reverts to the pre-drag position when intersecting another node", () => {
    intersecting.current = [{ id: "n2" }];
    const { result } = renderHook(() => usePreventNodeCollision(), { wrapper });
    const node = { id: "n1", position: { x: 0, y: 0 } } as never;
    act(() => result.current.onNodeDragStart({} as never, node));
    flowState.nodes = flowState.nodes.map((n) =>
      n.id === "n1" ? { ...n, position: { x: 200, y: 0 } } : n,
    );
    const moved = { id: "n1", position: { x: 200, y: 0 } } as never;
    act(() => result.current.onNodeDragStop({} as never, moved));
    expect(flowState.nodes.find((n) => n.id === "n1")?.position).toEqual({ x: 0, y: 0 });
  });

  it("no-ops if dragStop fires without a matching dragStart", () => {
    intersecting.current = [{ id: "n2" }];
    const { result } = renderHook(() => usePreventNodeCollision(), { wrapper });
    const moved = { id: "n1", position: { x: 200, y: 0 } } as never;
    flowState.nodes = flowState.nodes.map((n) =>
      n.id === "n1" ? { ...n, position: { x: 200, y: 0 } } : n,
    );
    act(() => result.current.onNodeDragStop({} as never, moved));
    expect(flowState.nodes.find((n) => n.id === "n1")?.position).toEqual({ x: 200, y: 0 });
  });
});
