import { describe, expect, it, vi, type Mock } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { ReactFlowProvider } from "@xyflow/react";
import { SubflowNode } from "../subflow-node";
import { NodeActionContext } from "../node-action-context";

function renderSubflow({
  subflowId = "complex-subflow",
  onOpenClick = vi.fn() as Mock,
}: {
  subflowId?: string;
  onOpenClick?: Mock;
} = {}) {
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
  it("emits onOpenClick with id, subflow id, and click origin coords", () => {
    const { onOpenClick } = renderSubflow();
    fireEvent.click(screen.getByLabelText("Open subflow Ticket Detail"), {
      clientX: 80,
      clientY: 120,
    });
    expect(onOpenClick).toHaveBeenCalledWith("n1", "complex-subflow", { x: 80, y: 120 });
  });

  it("emits onOpenClick on Enter key with rect-centre origin", () => {
    const { onOpenClick } = renderSubflow();
    const trigger = screen.getByLabelText("Open subflow Ticket Detail");
    // jsdom returns all-zero rects from getBoundingClientRect — that's
    // fine; what we want to assert is that an origin object IS supplied
    // (not that the coords are meaningful), keeping the test stable.
    fireEvent.keyDown(trigger, { key: "Enter" });
    expect(onOpenClick).toHaveBeenCalledTimes(1);
    expect(onOpenClick.mock.calls[0][0]).toBe("n1");
    expect(onOpenClick.mock.calls[0][1]).toBe("complex-subflow");
    expect(onOpenClick.mock.calls[0][2]).toMatchObject({
      x: expect.any(Number),
      y: expect.any(Number),
    });
  });

  it("does nothing when subflowId is missing", () => {
    const { onOpenClick } = renderSubflow({ subflowId: "" });
    fireEvent.click(screen.getByLabelText("Open subflow Ticket Detail"));
    expect(onOpenClick).not.toHaveBeenCalled();
  });
});
