import { describe, expect, it, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import type { NodeExecution } from "com.db.tws.xsight.flow.api";
import { NodeContextPreview } from "../node-context-preview";
import { NodeContextChip } from "../node-context-chip";

const EXECUTION: NodeExecution = {
  counts: [
    { status: "success", count: 10 },
    { status: "failed", count: 5 },
    { status: "running", count: 3 },
  ],
  preview: [
    { contextId: "p-1", label: "Payment #1", status: "failed", values: { amount: "€12" } },
    { contextId: "p-2", label: "Payment #2", status: "success" },
  ],
};

const DISPLAY = { columns: [{ key: "amount", label: "Amount" }] };

describe("NodeContextPreview", () => {
  it("renders rows, declared cells, and the counts-derived '+N more'", () => {
    render(<NodeContextPreview execution={EXECUTION} display={DISPLAY} />);

    expect(screen.getByText("Payment #1")).toBeInTheDocument();
    expect(screen.getByText("€12")).toBeInTheDocument();
    // 18 total (authoritative counts) − 2 preview rows = 16 more.
    expect(screen.getByText("+16 more")).toBeInTheDocument();
  });

  it("selecting a row reports its contextId", () => {
    const onSelect = vi.fn();
    render(
      <NodeContextPreview execution={EXECUTION} display={DISPLAY} onSelectContext={onSelect} />,
    );

    fireEvent.click(screen.getByText("Payment #2"));
    expect(onSelect).toHaveBeenCalledWith("p-2");
  });

  it("'Open full list' fires the host handoff", () => {
    const onOpen = vi.fn();
    render(<NodeContextPreview execution={EXECUTION} onOpenFullList={onOpen} />);

    fireEvent.click(screen.getByText(/Open full list/));
    expect(onOpen).toHaveBeenCalledTimes(1);
  });

  it("rows are inert without a selection handler", () => {
    render(<NodeContextPreview execution={EXECUTION} />);
    const row = screen.getByText("Payment #1").closest("button");
    expect(row).toBeDisabled();
  });

  it("never renders undeclared values (doctrine, component level)", () => {
    const execution: NodeExecution = {
      counts: [{ status: "success", count: 1 }],
      preview: [{ contextId: "p-9", label: "Row", values: { amount: "€1", secret: "LEAK" } }],
    };
    render(<NodeContextPreview execution={execution} display={DISPLAY} />);

    expect(screen.getByText("€1")).toBeInTheDocument();
    expect(screen.queryByText("LEAK")).not.toBeInTheDocument();
  });
});

describe("NodeContextChip", () => {
  it("renders failures first with counts, and toggles", () => {
    const onToggle = vi.fn();
    render(<NodeContextChip counts={EXECUTION.counts!} onToggle={onToggle} />);

    const chip = screen.getByRole("button");
    expect(chip.textContent).toContain("5 failed");
    // Failed segment precedes success in the DOM (display rank).
    expect(chip.textContent!.indexOf("5 failed")).toBeLessThan(
      chip.textContent!.indexOf("10 success"),
    );

    fireEvent.click(chip);
    expect(onToggle).toHaveBeenCalledTimes(1);
    expect(chip).toHaveAttribute("aria-expanded", "false");
  });
});
