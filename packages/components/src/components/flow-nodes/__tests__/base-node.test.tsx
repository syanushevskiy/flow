import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { ReactFlowProvider } from "@xyflow/react";
import { AppendixContext } from "../appendix-context";
import { BaseNode } from "../base-node";

/**
 * The per-node appendix toggle is offered only when there is appendix content
 * to reveal. A node with no title, no structured data, and no explicit
 * appendix prop has nothing to show, so the toggle must not appear.
 */
function renderNode(props: React.ComponentProps<typeof BaseNode>) {
  return render(
    <ReactFlowProvider>
      <AppendixContext.Provider value={{ enabledFor: () => false, onToggle: vi.fn() }}>
        <BaseNode {...props} />
      </AppendixContext.Provider>
    </ReactFlowProvider>,
  );
}

describe("BaseNode — per-node appendix toggle gating", () => {
  it("offers the toggle when the node has appendix content (a title)", () => {
    renderNode({ nodeId: "n1", title: "Some Node" });
    expect(screen.getByTestId("node-appendix-toggle-n1")).toBeInTheDocument();
  });

  it("hides the toggle when the node has nothing to reveal", () => {
    renderNode({ nodeId: "n1" });
    expect(screen.queryByTestId("node-appendix-toggle-n1")).toBeNull();
  });

  it("labels the toggle in plain language", () => {
    renderNode({ nodeId: "n1", title: "Some Node" });
    expect(screen.getByRole("button", { name: "Show this node's details" })).toBeInTheDocument();
  });
});
