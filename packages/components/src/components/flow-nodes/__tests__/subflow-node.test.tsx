import { describe, expect, it, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { ReactFlowProvider } from "@xyflow/react";
import { SubflowNode } from "../subflow-node";
import { NodeActionContext } from "../node-action-context";

function renderSubflow({
  subflowId = "complex-subflow",
  onOpenClick = vi.fn(),
}: { subflowId?: string; onOpenClick?: (nodeId: string, subflowId: string) => void } = {}) {
  render(
    <ReactFlowProvider>
      <NodeActionContext.Provider value={{ onOpenClick }}>
        <SubflowNode
          id="n1"
          type="subflow"
          selected={false}
          data={{ title: "Ticket Detail", subflowId }}
          isConnectable={false}
          xPos={0}
          yPos={0}
          zIndex={0}
          dragging={false}
          positionAbsoluteX={0}
          positionAbsoluteY={0}
        />
      </NodeActionContext.Provider>
    </ReactFlowProvider>,
  );
  return { onOpenClick };
}

describe("SubflowNode", () => {
  it("emits onOpenClick with the node id and subflow id on click", () => {
    const { onOpenClick } = renderSubflow();
    fireEvent.click(screen.getByLabelText("Open subflow Ticket Detail"));
    expect(onOpenClick).toHaveBeenCalledWith("n1", "complex-subflow");
  });

  it("emits onOpenClick on Enter key", () => {
    const { onOpenClick } = renderSubflow();
    const trigger = screen.getByLabelText("Open subflow Ticket Detail");
    fireEvent.keyDown(trigger, { key: "Enter" });
    expect(onOpenClick).toHaveBeenCalledWith("n1", "complex-subflow");
  });

  it("does nothing when subflowId is missing", () => {
    const { onOpenClick } = renderSubflow({ subflowId: "" });
    fireEvent.click(screen.getByLabelText("Open subflow Ticket Detail"));
    expect(onOpenClick).not.toHaveBeenCalled();
  });
});
