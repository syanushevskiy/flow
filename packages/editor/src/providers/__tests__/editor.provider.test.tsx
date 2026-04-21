import { describe, expect, it } from "vitest";
import { useContext } from "react";
import { render, screen } from "@testing-library/react";
import { EditorContext, EditorProvider } from "../editor.provider";

function Probe() {
  const ctx = useContext(EditorContext);
  return <div data-testid="probe">{ctx ? "has-ctx" : "no-ctx"}</div>;
}

describe("EditorProvider", () => {
  it("exposes a context value to descendants", () => {
    render(
      <EditorProvider>
        <Probe />
      </EditorProvider>,
    );
    expect(screen.getByTestId("probe").textContent).toBe("has-ctx");
  });

  it("renders without a context outside the provider", () => {
    render(<Probe />);
    expect(screen.getByTestId("probe").textContent).toBe("no-ctx");
  });

  it("accepts custom allowedOrigins", () => {
    render(
      <EditorProvider allowedOrigins={["https://approved.example.com"]}>
        <Probe />
      </EditorProvider>,
    );
    expect(screen.getByTestId("probe").textContent).toBe("has-ctx");
  });
});
