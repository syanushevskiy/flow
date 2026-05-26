import { describe, expect, it, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { ReactFlowProvider } from "@xyflow/react";
import { ParentFlowPill } from "../parent-flow-pill";

const wrap = (ui: React.ReactNode) => render(<ReactFlowProvider>{ui}</ReactFlowProvider>);

describe("ParentFlowPill", () => {
  it("shows the parent flow name with a back arrow", () => {
    wrap(<ParentFlowPill name="Complex Workflow" onBack={() => {}} />);
    expect(screen.getByRole("button", { name: "Back to Complex Workflow" })).toBeInTheDocument();
    expect(screen.getByText(/Back to Complex Workflow/)).toBeInTheDocument();
  });

  it("calls onBack with the click origin coords", () => {
    const onBack = vi.fn();
    wrap(<ParentFlowPill name="Parent" onBack={onBack} />);
    fireEvent.click(screen.getByRole("button", { name: "Back to Parent" }), {
      clientX: 42,
      clientY: 17,
    });
    expect(onBack).toHaveBeenCalledTimes(1);
    expect(onBack).toHaveBeenCalledWith({ x: 42, y: 17 });
  });
});
