import { describe, expect, it } from "vitest";
import { render } from "@testing-library/react";
import { FlowProvider } from "../FlowProvider";

describe("FlowProvider", () => {
  it("renders children", () => {
    const { getByText } = render(
      <FlowProvider>
        <span>child</span>
      </FlowProvider>,
    );
    expect(getByText("child")).toBeInTheDocument();
  });

  it("accepts custom allowedOrigins", () => {
    const { getByText } = render(
      <FlowProvider allowedOrigins={["https://host.example.com"]}>
        <span>ok</span>
      </FlowProvider>,
    );
    expect(getByText("ok")).toBeInTheDocument();
  });
});
