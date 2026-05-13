import { beforeEach, describe, expect, it } from "vitest";
import { render } from "@testing-library/react";
import { FlowCanvas } from "../flow-canvas";
import { resetEditor } from "../../stores/reset-editor";
import { setMode } from "../../stores/tool.store";

beforeEach(() => {
  resetEditor();
});

describe("FlowCanvas", () => {
  // FlowCanvas owns its own ReactFlowProvider — rendering it without an
  // external provider is the production topology and must not throw.
  it("renders without an external ReactFlowProvider (read mode)", () => {
    const { container } = render(<FlowCanvas />);
    expect(container.querySelector(".react-flow")).toBeInTheDocument();
  });

  it("renders in edit mode (exercises the isEditMode branch)", () => {
    setMode("edit");
    const { container } = render(<FlowCanvas />);
    expect(container.querySelector(".react-flow")).toBeInTheDocument();
  });
});
