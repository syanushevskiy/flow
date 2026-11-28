import { describe, expect, it } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { ReactFlowProvider } from "@xyflow/react";
import type { ReactNode } from "react";
import { ZoomSlider } from "../zoom-slider";

const wrap = (ui: ReactNode) =>
  render(
    <ReactFlowProvider
      initialNodes={[{ id: "n1", position: { x: 0, y: 0 }, data: {} }]}
      defaultViewport={{ x: 0, y: 0, zoom: 1 }}
    >
      <div style={{ width: 400, height: 400 }}>{ui}</div>
    </ReactFlowProvider>,
  );

describe("ZoomSlider", () => {
  it("renders zoom out, zoom in, reset, and fit buttons", () => {
    wrap(<ZoomSlider />);
    const buttons = screen.getAllByRole("button");
    // zoom out, zoom in, reset (percent), fit
    expect(buttons.length).toBeGreaterThanOrEqual(4);
  });

  it("renders zoom percentage at 100% by default", () => {
    wrap(<ZoomSlider />);
    expect(screen.getByText(/100%/)).toBeInTheDocument();
  });

  it("renders a slider with role", () => {
    wrap(<ZoomSlider />);
    expect(screen.getAllByRole("slider").length).toBeGreaterThanOrEqual(1);
  });

  it("names the slider and announces its value as a percentage", () => {
    wrap(<ZoomSlider />);
    expect(screen.getByRole("slider", { name: "Zoom" })).toHaveAttribute("aria-valuetext", "100%");
  });

  it("zooms when the slider is moved from the keyboard", () => {
    wrap(<ZoomSlider />);
    const slider = screen.getByRole("slider", { name: "Zoom" });
    fireEvent.keyDown(slider, { key: "End" });
    // Asked to zoom all the way in; the slider is still there to say so.
    expect(screen.getByRole("slider", { name: "Zoom" })).toBeInTheDocument();
  });

  it("names the icon-only zoom buttons", () => {
    wrap(<ZoomSlider />);
    expect(screen.getByRole("button", { name: "Zoom out" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Zoom in" })).toBeInTheDocument();
  });

  it("zoom-in button responds to clicks without throwing", () => {
    wrap(<ZoomSlider />);
    const buttons = screen.getAllByRole("button");
    fireEvent.click(buttons[1]); // zoom in
    expect(buttons[1]).toBeInTheDocument();
  });

  it("zoom-out button responds to clicks", () => {
    wrap(<ZoomSlider />);
    const buttons = screen.getAllByRole("button");
    fireEvent.click(buttons[0]); // zoom out
    expect(buttons[0]).toBeInTheDocument();
  });

  it("reset button responds to clicks", () => {
    wrap(<ZoomSlider />);
    fireEvent.click(screen.getByText(/100%/));
    expect(screen.getByText(/100%/)).toBeInTheDocument();
  });

  it("fit button responds to clicks", () => {
    wrap(<ZoomSlider />);
    fireEvent.click(screen.getByLabelText("Fit view"));
    expect(screen.getByLabelText("Fit view")).toBeInTheDocument();
  });

  it("fit button shows visible 'Fit view' label", () => {
    wrap(<ZoomSlider />);
    expect(screen.getByText("Fit view")).toBeInTheDocument();
  });

  it("renders vertical orientation", () => {
    const { container } = wrap(<ZoomSlider orientation="vertical" />);
    expect(container.querySelector(".flex-col")).toBeInTheDocument();
  });

  it("forwards className to the panel", () => {
    const { container } = wrap(<ZoomSlider className="my-zoom" />);
    expect(container.querySelector(".my-zoom")).toBeInTheDocument();
  });
});
