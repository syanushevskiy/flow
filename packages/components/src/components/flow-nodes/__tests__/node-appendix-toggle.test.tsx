import { describe, expect, it, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { AppendixContext } from "../appendix-context";
import { NodeAppendixToggle } from "../node-appendix-toggle";

describe("NodeAppendixToggle", () => {
  it("renders nothing when context has no onToggle (read-only)", () => {
    const { container } = render(<NodeAppendixToggle nodeId="n1" />);
    expect(container.firstChild).toBeNull();
  });

  it("renders a button when onToggle is provided", () => {
    render(
      <AppendixContext.Provider value={{ enabledFor: () => false, onToggle: vi.fn() }}>
        <NodeAppendixToggle nodeId="n1" />
      </AppendixContext.Provider>,
    );
    expect(screen.getByRole("button", { name: "Show this node's details" })).toBeInTheDocument();
  });

  it("uses a plain-language, state-aware label", () => {
    const { rerender } = render(
      <AppendixContext.Provider value={{ enabledFor: () => false, onToggle: vi.fn() }}>
        <NodeAppendixToggle nodeId="n1" />
      </AppendixContext.Provider>,
    );
    // Off → invites showing; on → invites hiding. No internal "appendix" jargon.
    expect(screen.getByRole("button", { name: "Show this node's details" })).toBeInTheDocument();
    rerender(
      <AppendixContext.Provider value={{ enabledFor: () => true, onToggle: vi.fn() }}>
        <NodeAppendixToggle nodeId="n1" />
      </AppendixContext.Provider>,
    );
    expect(screen.getByRole("button", { name: "Hide this node's details" })).toBeInTheDocument();
  });

  it("aria-pressed reflects enabledFor result", () => {
    render(
      <AppendixContext.Provider value={{ enabledFor: (id) => id === "n1", onToggle: vi.fn() }}>
        <NodeAppendixToggle nodeId="n1" />
      </AppendixContext.Provider>,
    );
    expect(screen.getByRole("button")).toHaveAttribute("aria-pressed", "true");
  });

  it("dispatches onToggle with the nodeId on click", () => {
    const onToggle = vi.fn();
    render(
      <AppendixContext.Provider value={{ enabledFor: () => false, onToggle }}>
        <NodeAppendixToggle nodeId="n1" />
      </AppendixContext.Provider>,
    );
    fireEvent.click(screen.getByRole("button"));
    expect(onToggle).toHaveBeenCalledWith("n1");
  });

  it("stops the click from bubbling to the node (so it never selects it)", () => {
    // React Flow selects a node from a click that reaches the node element;
    // selection opens the Properties drawer. The toggle must swallow its own
    // click so only the appendix flips.
    const nodeClick = vi.fn();
    render(
      <div onClick={nodeClick}>
        <AppendixContext.Provider value={{ enabledFor: () => false, onToggle: vi.fn() }}>
          <NodeAppendixToggle nodeId="n1" />
        </AppendixContext.Provider>
      </div>,
    );
    fireEvent.click(screen.getByTestId("node-appendix-toggle-n1"));
    expect(nodeClick).not.toHaveBeenCalled();
  });

  it("data-testid lets e2e find a specific node's toggle", () => {
    render(
      <AppendixContext.Provider value={{ enabledFor: () => false, onToggle: vi.fn() }}>
        <NodeAppendixToggle nodeId="my-node-id" />
      </AppendixContext.Provider>,
    );
    expect(screen.getByTestId("node-appendix-toggle-my-node-id")).toBeInTheDocument();
  });
});
