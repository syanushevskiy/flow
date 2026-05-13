import { describe, expect, it } from "vitest";
import { renderHook, render } from "@testing-library/react";
import { ReactFlowProvider } from "@xyflow/react";
import type { ReactNode } from "react";
import { AppendixContext, useAppendix } from "../appendix-context";
import { BaseNode } from "../base-node";

const flowWrapper = ({ children }: { children: ReactNode }) => (
  <ReactFlowProvider>{children}</ReactFlowProvider>
);

describe("AppendixContext", () => {
  it("default value is { enabled: false }", () => {
    const { result } = renderHook(() => useAppendix());
    expect(result.current).toEqual({ enabled: false });
  });

  it("provider overrides default", () => {
    const { result } = renderHook(() => useAppendix(), {
      wrapper: ({ children }) => (
        <AppendixContext.Provider value={{ enabled: true }}>{children}</AppendixContext.Provider>
      ),
    });
    expect(result.current.enabled).toBe(true);
  });
});

describe("BaseNode appendix integration", () => {
  it("does not render the appendix when context is disabled", () => {
    const { container } = render(<BaseNode nodeId="n1" title="Alpha" />, { wrapper: flowWrapper });
    expect(container.querySelector(".node-appendix")).toBeNull();
  });

  it("renders the appendix with title fallback when context is enabled", () => {
    const { container, getAllByText } = render(
      <AppendixContext.Provider value={{ enabled: true }}>
        <BaseNode nodeId="n1" title="Alpha" />
      </AppendixContext.Provider>,
      { wrapper: flowWrapper },
    );
    expect(container.querySelector(".node-appendix")).toBeInTheDocument();
    // "Alpha" appears in both the header and the appendix.
    expect(getAllByText("Alpha").length).toBeGreaterThanOrEqual(2);
  });

  it("renders the explicit appendix content when provided", () => {
    const { getByText } = render(
      <AppendixContext.Provider value={{ enabled: true }}>
        <BaseNode nodeId="n1" title="Alpha" appendix={<em>metadata</em>} />
      </AppendixContext.Provider>,
      { wrapper: flowWrapper },
    );
    expect(getByText("metadata")).toBeInTheDocument();
  });

  it("uses the explicit appendixPosition override", () => {
    const { container } = render(
      <AppendixContext.Provider value={{ enabled: true }}>
        <BaseNode nodeId="n1" title="Alpha" appendixPosition="left" />
      </AppendixContext.Provider>,
      { wrapper: flowWrapper },
    );
    expect(container.querySelector(".node-appendix")?.className).toContain("-left-full");
  });

  it("hides the appendix when there is nothing to show (no title, no slot, no data)", () => {
    const { container } = render(
      <AppendixContext.Provider value={{ enabled: true }}>
        <BaseNode nodeId="n1" />
      </AppendixContext.Provider>,
      { wrapper: flowWrapper },
    );
    expect(container.querySelector(".node-appendix")).toBeNull();
  });
});
