import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { ReactFlowProvider } from "@xyflow/react";
import { BaseNode } from "./base-node";
import { NodeActionContext, type NodeActionCallbacks } from "./node-action-context";

function renderWithProvider(ui: React.ReactElement, callbacks: NodeActionCallbacks = {}) {
  return render(
    <ReactFlowProvider>
      <NodeActionContext.Provider value={callbacks}>{ui}</NodeActionContext.Provider>
    </ReactFlowProvider>,
  );
}

describe("BaseNode", () => {
  it("renders title and subtitle centered", () => {
    renderWithProvider(<BaseNode nodeId="n1" title="My Title" subtitle="My Subtitle" />);

    expect(screen.getByText("My Title")).toBeInTheDocument();
    expect(screen.getByText("My Subtitle")).toBeInTheDocument();
  });

  it("renders without title or subtitle", () => {
    const { container } = renderWithProvider(<BaseNode nodeId="n1" />);

    const node = container.firstElementChild as HTMLElement;
    expect(node).toBeInTheDocument();
    expect(node).toHaveAttribute("data-variant", "default");
  });

  it("renders children in content slot", () => {
    renderWithProvider(
      <BaseNode nodeId="n1" title="Node">
        <span data-testid="custom-content">Custom</span>
      </BaseNode>,
    );

    expect(screen.getByTestId("custom-content")).toBeInTheDocument();
  });

  it("applies selected ring when selected", () => {
    const { container } = renderWithProvider(<BaseNode nodeId="n1" title="Node" selected />);

    const node = container.firstElementChild as HTMLElement;
    expect(node.className).toContain("ring-2");
    expect(node.className).toContain("ring-primary");
  });

  it("renders folded corner and close button in edit mode", () => {
    const { container } = renderWithProvider(<BaseNode nodeId="n1" title="Node" mode="edit" />);

    expect(screen.getByLabelText("Close node")).toBeInTheDocument();
    expect(container.querySelector("svg")).toBeInTheDocument();
  });

  it("renders no close cross outside edit mode (display/submit are read surfaces)", () => {
    renderWithProvider(<BaseNode nodeId="n1" title="Node" />); // default read
    expect(screen.queryByLabelText("Close node")).not.toBeInTheDocument();

    renderWithProvider(<BaseNode nodeId="n2" title="Node" mode="submit" />);
    expect(screen.queryByLabelText("Close node")).not.toBeInTheDocument();
  });

  it("calls onClose with nodeId when close button is clicked", () => {
    const onClose = vi.fn();
    renderWithProvider(<BaseNode nodeId="n1" title="Node" mode="edit" />, { onClose });

    fireEvent.click(screen.getByLabelText("Close node"));
    expect(onClose).toHaveBeenCalledWith("n1");
  });

  it("close button is safe to click without onClose callback", () => {
    renderWithProvider(<BaseNode nodeId="n1" title="Node" mode="edit" />);

    expect(() => {
      fireEvent.click(screen.getByLabelText("Close node"));
    }).not.toThrow();
  });

  // -- Mode-based actions --

  it("renders Display button by default (read mode)", () => {
    renderWithProvider(<BaseNode nodeId="n1" title="Node" />);

    expect(screen.getByLabelText("Display")).toBeInTheDocument();
    expect(screen.getByText("Display")).toBeInTheDocument();
    expect(screen.queryByLabelText("Settings")).not.toBeInTheDocument();
    expect(screen.queryByLabelText("Link stage")).not.toBeInTheDocument();
  });

  it("calls onDisplayClick with nodeId in read mode", () => {
    const onDisplayClick = vi.fn();
    renderWithProvider(<BaseNode nodeId="n1" title="Node" mode="read" />, { onDisplayClick });

    fireEvent.click(screen.getByLabelText("Display"));
    expect(onDisplayClick).toHaveBeenCalledWith("n1");
  });

  it("renders Settings and Link stage buttons in edit mode", () => {
    renderWithProvider(<BaseNode nodeId="n1" title="Node" mode="edit" />);

    expect(screen.getByLabelText("Settings")).toBeInTheDocument();
    expect(screen.getByLabelText("Link stage")).toBeInTheDocument();
    expect(screen.queryByLabelText("Display")).not.toBeInTheDocument();
  });

  it("calls onSettingsClick with nodeId in edit mode", () => {
    const onSettingsClick = vi.fn();
    renderWithProvider(<BaseNode nodeId="n1" title="Node" mode="edit" />, { onSettingsClick });

    fireEvent.click(screen.getByLabelText("Settings"));
    expect(onSettingsClick).toHaveBeenCalledWith("n1");
  });

  it("calls onLinkStageClick with nodeId in edit mode", () => {
    const onLinkStageClick = vi.fn();
    renderWithProvider(<BaseNode nodeId="n1" title="Node" mode="edit" />, { onLinkStageClick });

    fireEvent.click(screen.getByLabelText("Link stage"));
    expect(onLinkStageClick).toHaveBeenCalledWith("n1");
  });

  it("edit-mode action buttons are safe to click without callbacks", () => {
    renderWithProvider(<BaseNode nodeId="n1" title="Node" mode="edit" />);

    expect(() => {
      fireEvent.click(screen.getByLabelText("Settings"));
      fireEvent.click(screen.getByLabelText("Link stage"));
    }).not.toThrow();
  });

  it("context mode overrides default but is overridden by prop mode", () => {
    renderWithProvider(<BaseNode nodeId="n1" title="Node" mode="edit" />, { mode: "submit" });

    // prop wins over context
    expect(screen.getByLabelText("Settings")).toBeInTheDocument();
    expect(screen.queryByLabelText("Submit")).not.toBeInTheDocument();
  });

  it("inherits mode from NodeActionContext when prop not set", () => {
    renderWithProvider(<BaseNode nodeId="n1" title="Node" />, { mode: "submit" });

    expect(screen.getByLabelText("Submit")).toBeInTheDocument();
    expect(screen.getByLabelText("Monitor")).toBeInTheDocument();
  });

  it("renders Submit and Monitor buttons in submit mode", () => {
    renderWithProvider(<BaseNode nodeId="n1" title="Node" mode="submit" />);

    expect(screen.getByLabelText("Submit")).toBeInTheDocument();
    expect(screen.getByLabelText("Monitor")).toBeInTheDocument();
    expect(screen.queryByLabelText("Settings")).not.toBeInTheDocument();
    expect(screen.queryByLabelText("Link stage")).not.toBeInTheDocument();
  });

  it("calls onSubmitClick with nodeId in submit mode", () => {
    const onSubmitClick = vi.fn();
    renderWithProvider(<BaseNode nodeId="n1" title="Node" mode="submit" />, { onSubmitClick });

    fireEvent.click(screen.getByLabelText("Submit"));
    expect(onSubmitClick).toHaveBeenCalledWith("n1");
  });

  it("calls onMonitorClick with nodeId in submit mode", () => {
    const onMonitorClick = vi.fn();
    renderWithProvider(<BaseNode nodeId="n1" title="Node" mode="submit" />, { onMonitorClick });

    fireEvent.click(screen.getByLabelText("Monitor"));
    expect(onMonitorClick).toHaveBeenCalledWith("n1");
  });

  it("applies custom className", () => {
    const { container } = renderWithProvider(
      <BaseNode nodeId="n1" title="Node" className="border-l-4 border-l-emerald-500" />,
    );

    const node = container.firstElementChild as HTMLElement;
    expect(node.className).toContain("border-l-4");
    expect(node.className).toContain("border-l-emerald-500");
  });

  it("forwards ref to the root element", () => {
    const ref = vi.fn();
    renderWithProvider(<BaseNode ref={ref} nodeId="n1" title="Node" />);

    expect(ref).toHaveBeenCalledWith(expect.any(HTMLDivElement));
  });

  it("renders a custom actions slot when provided, replacing mode buttons", () => {
    renderWithProvider(
      <BaseNode nodeId="n1" title="Node" actions={<button data-testid="custom">Custom</button>} />,
    );
    expect(screen.getByTestId("custom")).toBeInTheDocument();
    expect(screen.queryByLabelText("Display")).not.toBeInTheDocument();
  });

  it("actions={null} renders no action footer at all", () => {
    renderWithProvider(<BaseNode nodeId="n1" title="Node" actions={null} />);
    expect(screen.queryByLabelText("Display")).not.toBeInTheDocument();
    expect(screen.queryByLabelText("Settings")).not.toBeInTheDocument();
  });

  // -- Execution-context overlay --

  describe("execution overlay", () => {
    const execution = {
      counts: [
        { status: "failed", count: 1 },
        { status: "success", count: 4 },
      ],
    };

    it("renders the context chip when the execution slice carries counts", () => {
      renderWithProvider(<BaseNode nodeId="n1" title="Node" data={{ execution }} />);
      expect(screen.getByRole("button", { name: /execution contexts/i })).toBeInTheDocument();
    });

    it("renders no chip without an execution slice", () => {
      renderWithProvider(<BaseNode nodeId="n1" title="Node" />);
      expect(screen.queryByRole("button", { name: /execution contexts/i })).toBeNull();
    });

    it("derives the ring from the worst aggregate status", () => {
      const { container } = renderWithProvider(
        <BaseNode nodeId="n1" title="Node" data={{ execution }} />,
      );
      expect(container.querySelector('[data-status="failed"]')).toBeInTheDocument();
    });

    it("chip toggles aria-expanded; Escape closes and returns focus to the chip", () => {
      renderWithProvider(<BaseNode nodeId="n1" title="Node" data={{ execution }} />);
      const chip = screen.getByRole("button", { name: /execution contexts/i });

      fireEvent.click(chip);
      expect(chip).toHaveAttribute("aria-expanded", "true");

      // Escape may fire while focus sits inside the portalled preview —
      // closing must restore focus to the triggering chip (WCAG).
      fireEvent.keyDown(document, { key: "Escape" });
      expect(chip).toHaveAttribute("aria-expanded", "false");
      expect(chip).toHaveFocus();
    });

    it("a pointerdown outside any context UI closes the preview", () => {
      renderWithProvider(<BaseNode nodeId="n1" title="Node" data={{ execution }} />);
      const chip = screen.getByRole("button", { name: /execution contexts/i });

      fireEvent.click(chip);
      fireEvent.pointerDown(document.body);
      expect(chip).toHaveAttribute("aria-expanded", "false");
    });

    it("marks a node the focused context did not reach with data-dimmed", () => {
      const { container } = renderWithProvider(
        <BaseNode nodeId="n1" title="Node" data={{ dimmed: true }} />,
      );
      expect(container.querySelector("[data-dimmed]")).toBeInTheDocument();
    });

    it("shows a non-canonical focused status as a muted label, without a ring", () => {
      const { container } = renderWithProvider(
        <BaseNode nodeId="n1" title="Node" data={{ execution: { status: "on-hold" } }} />,
      );
      expect(screen.getByText("on-hold")).toBeInTheDocument();
      expect(container.querySelector("[data-status]")).toBeNull();
    });
  });
});
