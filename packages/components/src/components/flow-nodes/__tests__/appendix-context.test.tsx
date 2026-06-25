import { describe, expect, it, vi } from "vitest";
import { renderHook, render, fireEvent, screen } from "@testing-library/react";
import { ReactFlowProvider } from "@xyflow/react";
import type { ReactNode } from "react";
import { AppendixContext, useAppendix } from "../appendix-context";
import { BaseNode } from "../base-node";

const flowWrapper = ({ children }: { children: ReactNode }) => (
  <ReactFlowProvider>{children}</ReactFlowProvider>
);

describe("AppendixContext", () => {
  it("default value: enabledFor returns false, onToggle undefined", () => {
    const { result } = renderHook(() => useAppendix());
    expect(result.current.enabledFor("any-id")).toBe(false);
    expect(result.current.onToggle).toBeUndefined();
  });

  it("provider's enabledFor controls visibility per node", () => {
    const { result } = renderHook(() => useAppendix(), {
      wrapper: ({ children }) => (
        <AppendixContext.Provider value={{ enabledFor: (id) => id === "n1" }}>
          {children}
        </AppendixContext.Provider>
      ),
    });
    expect(result.current.enabledFor("n1")).toBe(true);
    expect(result.current.enabledFor("n2")).toBe(false);
  });
});

describe("BaseNode appendix integration", () => {
  it("does not render the appendix when enabledFor returns false", () => {
    const { container } = render(<BaseNode nodeId="n1" title="Alpha" />, { wrapper: flowWrapper });
    expect(container.querySelector(".node-appendix")).toBeNull();
  });

  it("renders the appendix with title fallback when enabled and no structured data", () => {
    const { container, getAllByText } = render(
      <AppendixContext.Provider value={{ enabledFor: () => true }}>
        <BaseNode nodeId="n1" title="Alpha" />
      </AppendixContext.Provider>,
      { wrapper: flowWrapper },
    );
    expect(container.querySelector(".node-appendix")).toBeInTheDocument();
    expect(getAllByText("Alpha").length).toBeGreaterThanOrEqual(2);
  });

  it("renders structured rows derived from the node form", () => {
    const data = {
      form: {
        schema: {
          type: "object",
          properties: {
            sql: { type: "string", title: "SQL", default: "SELECT 1\nFROM t" },
            id: { type: "string", title: "ID", default: "validation" },
          },
        },
        uiSchema: { sql: { "ui:widget": "textarea" } },
      },
    };
    const { container } = render(
      <AppendixContext.Provider value={{ enabledFor: () => true }}>
        <BaseNode nodeId="n1" title="Alpha" data={data} />
      </AppendixContext.Provider>,
      { wrapper: flowWrapper },
    );
    expect(screen.getByText("SQL")).toBeInTheDocument();
    expect(screen.getByText("ID")).toBeInTheDocument();
    expect(screen.getByText("validation")).toBeInTheDocument();
    // RTL normalises whitespace in getByText; check the raw textContent to
    // confirm newlines made it through the render pipeline.
    const dds = container.querySelectorAll("dd");
    const preDd = Array.from(dds).find((el) => el.className.includes("whitespace-pre-wrap"));
    expect(preDd?.textContent).toBe("SELECT 1\nFROM t");
  });

  it("explicit `appendix` prop wins over the form-derived appendix", () => {
    const data = {
      form: {
        schema: {
          type: "object",
          properties: { sql: { type: "string", title: "SQL", default: "x" } },
        },
        uiSchema: { sql: { "ui:widget": "textarea" } },
      },
    };
    const { getByText } = render(
      <AppendixContext.Provider value={{ enabledFor: () => true }}>
        <BaseNode nodeId="n1" title="Alpha" data={data} appendix={<em>override</em>} />
      </AppendixContext.Provider>,
      { wrapper: flowWrapper },
    );
    expect(getByText("override")).toBeInTheDocument();
    expect(() => getByText("SQL")).toThrow();
  });

  it("renders per-node toggle button when context.onToggle is provided", () => {
    const onToggle = vi.fn();
    render(
      <AppendixContext.Provider value={{ enabledFor: () => false, onToggle }}>
        <BaseNode nodeId="my-id" title="Alpha" />
      </AppendixContext.Provider>,
      { wrapper: flowWrapper },
    );
    expect(screen.getByTestId("node-appendix-toggle-my-id")).toBeInTheDocument();
  });

  it("clicking per-node toggle dispatches onToggle(nodeId)", () => {
    const onToggle = vi.fn();
    render(
      <AppendixContext.Provider value={{ enabledFor: () => false, onToggle }}>
        <BaseNode nodeId="my-id" title="Alpha" />
      </AppendixContext.Provider>,
      { wrapper: flowWrapper },
    );
    fireEvent.click(screen.getByTestId("node-appendix-toggle-my-id"));
    expect(onToggle).toHaveBeenCalledWith("my-id");
  });

  it("uses explicit appendixPosition override", () => {
    const { container } = render(
      <AppendixContext.Provider value={{ enabledFor: () => true }}>
        <BaseNode nodeId="n1" title="Alpha" appendixPosition="left" />
      </AppendixContext.Provider>,
      { wrapper: flowWrapper },
    );
    expect(container.querySelector(".node-appendix")?.className).toContain("-left-full");
  });

  it("hides appendix when there is nothing to show", () => {
    const { container } = render(
      <AppendixContext.Provider value={{ enabledFor: () => true }}>
        <BaseNode nodeId="n1" />
      </AppendixContext.Provider>,
      { wrapper: flowWrapper },
    );
    expect(container.querySelector(".node-appendix")).toBeNull();
  });
});
