import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, render, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { FlowCanvas } from "../flow-canvas";
import { flowState, resetFlow } from "../../stores/flow.store";
import { resetEditor } from "../../stores/reset-editor";
import { setMode } from "../../stores/tool.store";

vi.mock("com.db.tws.xsight.flow.core", async () => {
  const actual = await vi.importActual<typeof import("com.db.tws.xsight.flow.core")>(
    "com.db.tws.xsight.flow.core",
  );
  return {
    ...actual,
    // ELK is async + lazy-imports a 400KB bundle in real runs; for this
    // integration test we just echo the input positions back so the canvas
    // renders without needing the ELK worker.
    applyElkLayout: vi.fn(async (nodes: { id: string; position: { x: number; y: number } }[]) => ({
      nodes: nodes.map((n) => ({ ...n })),
      edgeRoutings: new Map(),
    })),
  };
});

beforeEach(() => {
  resetFlow();
  resetEditor();
  flowState.nodes = [
    {
      id: "n1",
      type: "regular",
      title: "Alpha",
      position: { x: 0, y: 0 },
      data: { title: "Alpha" },
    },
    {
      id: "n2",
      type: "regular",
      title: "Beta",
      position: { x: 300, y: 0 },
      data: { title: "Beta" },
    },
  ];
});

afterEach(() => {
  vi.clearAllMocks();
});

describe("FlowCanvas — direction → handle orientation wiring", () => {
  it("renders left/right handles by default (horizontal layout)", async () => {
    const { container } = render(<FlowCanvas />);
    await waitFor(() =>
      expect(container.querySelector(".react-flow__handle-left")).toBeInTheDocument(),
    );
    expect(container.querySelector(".react-flow__handle-right")).toBeInTheDocument();
    expect(container.querySelector(".react-flow__handle-top")).not.toBeInTheDocument();
    expect(container.querySelector(".react-flow__handle-bottom")).not.toBeInTheDocument();
  });

  it("re-renders handles on top/bottom when the user toggles vertical", async () => {
    const user = userEvent.setup();
    const { container, getByLabelText } = render(<FlowCanvas />);
    await waitFor(() =>
      expect(container.querySelector(".react-flow__handle-left")).toBeInTheDocument(),
    );

    // The direction lives in the View options menu.
    await act(async () => {
      await user.click(getByLabelText("View options"));
    });
    await act(async () => {
      await user.click(getByLabelText("Vertical layout"));
    });

    await waitFor(() =>
      expect(container.querySelector(".react-flow__handle-top")).toBeInTheDocument(),
    );
    expect(container.querySelector(".react-flow__handle-bottom")).toBeInTheDocument();
    expect(container.querySelector(".react-flow__handle-left")).not.toBeInTheDocument();
    expect(container.querySelector(".react-flow__handle-right")).not.toBeInTheDocument();
  });

  it("collision handler (edit mode) does not break the orientation wiring", async () => {
    setMode("edit");
    const user = userEvent.setup();
    const { container, getByLabelText } = render(<FlowCanvas />);
    await waitFor(() =>
      expect(container.querySelector(".react-flow__handle-left")).toBeInTheDocument(),
    );
    await act(async () => {
      await user.click(getByLabelText("View options"));
    });
    await act(async () => {
      await user.click(getByLabelText("Vertical layout"));
    });
    await waitFor(() =>
      expect(container.querySelector(".react-flow__handle-top")).toBeInTheDocument(),
    );
  });
});
