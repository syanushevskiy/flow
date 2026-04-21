import { describe, expect, it } from "vitest";
import { renderHook } from "@testing-library/react";
import { FlowProvider } from "../FlowProvider";
import { useFlow } from "../useFlow";

describe("useFlow", () => {
  it("throws when called outside a FlowProvider", () => {
    expect(() => renderHook(() => useFlow())).toThrow(/useFlow must be used within a FlowProvider/);
  });

  it("returns the context shape inside a FlowProvider", () => {
    const wrapper = ({ children }: { children: React.ReactNode }) => (
      <FlowProvider>{children}</FlowProvider>
    );
    const { result } = renderHook(() => useFlow(), { wrapper });
    expect(typeof result.current.sendFlowData).toBe("function");
    expect(result.current.lastEvent).toBeNull();
    expect(result.current.isReady).toBe(false);
  });
});
