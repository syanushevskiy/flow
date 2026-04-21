import { describe, expect, it } from "vitest";
import { render } from "@testing-library/react";
import { FlowProvider } from "../FlowProvider";
import { FlowEditor } from "../FlowEditor";

describe("FlowEditor", () => {
  it("renders an iframe with the default src", () => {
    const { container } = render(
      <FlowProvider>
        <FlowEditor />
      </FlowProvider>,
    );
    const iframe = container.querySelector("iframe");
    expect(iframe).toBeInTheDocument();
    expect(iframe?.getAttribute("title")).toBe("Flow Editor");
  });

  it("uses the provided src prop", () => {
    const { container } = render(
      <FlowProvider>
        <FlowEditor src="https://cdn/foo.html" />
      </FlowProvider>,
    );
    expect(container.querySelector("iframe")?.getAttribute("src")).toBe("https://cdn/foo.html");
  });

  it("forwards className and style", () => {
    const { container } = render(
      <FlowProvider>
        <FlowEditor className="my-iframe" style={{ height: 480 }} />
      </FlowProvider>,
    );
    const iframe = container.querySelector("iframe") as HTMLIFrameElement;
    expect(iframe.className).toBe("my-iframe");
    expect(iframe.style.height).toBe("480px");
  });
});
