import { beforeEach, describe, expect, it } from "vitest";
import { render } from "@testing-library/react";
import { ReactFlowProvider } from "@xyflow/react";
import { FlowCanvas } from "../flow-canvas";
import { resetEditor } from "../../stores/reset-editor";
import { setMode } from "../../stores/tool.store";

beforeEach(() => {
  resetEditor();
});

describe("FlowCanvas", () => {
  it("renders the ReactFlow canvas in read mode by default", () => {
    const { container } = render(
      <ReactFlowProvider>
        <FlowCanvas />
      </ReactFlowProvider>,
    );
    expect(container.querySelector(".react-flow")).toBeInTheDocument();
  });

  it("renders the ReactFlow canvas in edit mode (exercises the isEditMode branch)", () => {
    setMode("edit");
    const { container } = render(
      <ReactFlowProvider>
        <FlowCanvas />
      </ReactFlowProvider>,
    );
    expect(container.querySelector(".react-flow")).toBeInTheDocument();
  });
});
