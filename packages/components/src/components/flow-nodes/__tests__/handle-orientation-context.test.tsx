import { describe, expect, it } from "vitest";
import { render } from "@testing-library/react";
import { ReactFlowProvider, Position } from "@xyflow/react";
import { renderHook } from "@testing-library/react";
import type { ReactNode } from "react";
import { HandleOrientationContext, useHandleOrientation } from "../handle-orientation-context";
import { NodePrimitive } from "../node-primitive";

const flowWrapper = ({ children }: { children: ReactNode }) => (
  <ReactFlowProvider>{children}</ReactFlowProvider>
);

describe("useHandleOrientation", () => {
  it("defaults to horizontal (Left/Right)", () => {
    const { result } = renderHook(() => useHandleOrientation());
    expect(result.current.target).toBe(Position.Left);
    expect(result.current.source).toBe(Position.Right);
    expect(result.current.axis).toBe("x");
  });

  it("resolves vertical to Top/Bottom", () => {
    const { result } = renderHook(() => useHandleOrientation(), {
      wrapper: ({ children }) => (
        <HandleOrientationContext.Provider value="vertical">
          {children}
        </HandleOrientationContext.Provider>
      ),
    });
    expect(result.current.target).toBe(Position.Top);
    expect(result.current.source).toBe(Position.Bottom);
    expect(result.current.axis).toBe("y");
  });
});

describe("NodePrimitive handles follow orientation context", () => {
  it("renders Left/Right handles by default", () => {
    const { container } = render(<NodePrimitive nodeId="n1" />, { wrapper: flowWrapper });
    expect(container.querySelector(".react-flow__handle-left")).toBeInTheDocument();
    expect(container.querySelector(".react-flow__handle-right")).toBeInTheDocument();
  });

  it("renders Top/Bottom handles in vertical orientation", () => {
    const { container } = render(
      <HandleOrientationContext.Provider value="vertical">
        <NodePrimitive nodeId="n1" />
      </HandleOrientationContext.Provider>,
      { wrapper: flowWrapper },
    );
    expect(container.querySelector(".react-flow__handle-top")).toBeInTheDocument();
    expect(container.querySelector(".react-flow__handle-bottom")).toBeInTheDocument();
    expect(container.querySelector(".react-flow__handle-left")).not.toBeInTheDocument();
    expect(container.querySelector(".react-flow__handle-right")).not.toBeInTheDocument();
  });

  it("offsets along the y-axis in vertical orientation", () => {
    const { container } = render(
      <HandleOrientationContext.Provider value="vertical">
        <NodePrimitive nodeId="n1" handleOffset={12} />
      </HandleOrientationContext.Provider>,
      { wrapper: flowWrapper },
    );
    const top = container.querySelector<HTMLElement>(".react-flow__handle-top");
    const bottom = container.querySelector<HTMLElement>(".react-flow__handle-bottom");
    expect(top?.style.top).toBe("-12px");
    expect(bottom?.style.bottom).toBe("-12px");
  });

  it("offsets along the x-axis in horizontal orientation", () => {
    const { container } = render(<NodePrimitive nodeId="n1" handleOffset={8} />, {
      wrapper: flowWrapper,
    });
    const left = container.querySelector<HTMLElement>(".react-flow__handle-left");
    const right = container.querySelector<HTMLElement>(".react-flow__handle-right");
    expect(left?.style.left).toBe("-8px");
    expect(right?.style.right).toBe("-8px");
  });
});
