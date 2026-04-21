import { describe, expect, it } from "vitest";
import { act, fireEvent, render, renderHook } from "@testing-library/react";
import { useActionsDropdown } from "../use-actions-dropdown";

describe("useActionsDropdown", () => {
  it("starts closed", () => {
    const { result } = renderHook(() => useActionsDropdown());
    expect(result.current.open).toBe(false);
  });

  it("toggle flips the open state", () => {
    const { result } = renderHook(() => useActionsDropdown());
    act(() => result.current.toggle());
    expect(result.current.open).toBe(true);
    act(() => result.current.toggle());
    expect(result.current.open).toBe(false);
  });

  it("close() sets open=false", () => {
    const { result } = renderHook(() => useActionsDropdown());
    act(() => result.current.toggle());
    act(() => result.current.close());
    expect(result.current.open).toBe(false);
  });

  it("closes when clicking outside the container", () => {
    function Harness() {
      const { open, toggle, containerRef } = useActionsDropdown();
      return (
        <div>
          <div ref={containerRef} data-testid="container">
            <button type="button" onClick={toggle}>
              toggle
            </button>
          </div>
          <span data-testid="open-state">{open ? "open" : "closed"}</span>
          <div data-testid="outside">outside</div>
        </div>
      );
    }
    const { getByText, getByTestId } = render(<Harness />);
    fireEvent.click(getByText("toggle"));
    expect(getByTestId("open-state").textContent).toBe("open");

    fireEvent.mouseDown(getByTestId("outside"));
    expect(getByTestId("open-state").textContent).toBe("closed");
  });

  it("does nothing on outside mousedown when already closed", () => {
    function Harness() {
      const { open, containerRef } = useActionsDropdown();
      return (
        <div>
          <div ref={containerRef} data-testid="container" />
          <span data-testid="open-state">{open ? "open" : "closed"}</span>
          <div data-testid="outside">outside</div>
        </div>
      );
    }
    const { getByTestId } = render(<Harness />);
    fireEvent.mouseDown(getByTestId("outside"));
    expect(getByTestId("open-state").textContent).toBe("closed");
  });

  it("closes on Escape keydown when open", () => {
    function Harness() {
      const { open, toggle, containerRef, triggerRef } = useActionsDropdown();
      return (
        <div>
          <div ref={containerRef}>
            <button ref={triggerRef} type="button" onClick={toggle}>
              toggle
            </button>
          </div>
          <span data-testid="open-state">{open ? "open" : "closed"}</span>
        </div>
      );
    }
    const { getByText, getByTestId } = render(<Harness />);
    fireEvent.click(getByText("toggle"));
    fireEvent.keyDown(document, { key: "Escape" });
    expect(getByTestId("open-state").textContent).toBe("closed");
  });

  it("does not close on a non-Escape keydown", () => {
    function Harness() {
      const { open, toggle, containerRef } = useActionsDropdown();
      return (
        <div>
          <div ref={containerRef}>
            <button type="button" onClick={toggle}>
              toggle
            </button>
          </div>
          <span data-testid="open-state">{open ? "open" : "closed"}</span>
        </div>
      );
    }
    const { getByText, getByTestId } = render(<Harness />);
    fireEvent.click(getByText("toggle"));
    fireEvent.keyDown(document, { key: "a" });
    expect(getByTestId("open-state").textContent).toBe("open");
  });

  it("does not close on mousedown inside the container", () => {
    function Harness() {
      const { open, toggle, containerRef } = useActionsDropdown();
      return (
        <div>
          <div ref={containerRef} data-testid="container">
            <button type="button" onClick={toggle}>
              toggle
            </button>
            <div data-testid="inside">inside</div>
          </div>
          <span data-testid="open-state">{open ? "open" : "closed"}</span>
        </div>
      );
    }
    const { getByText, getByTestId } = render(<Harness />);
    fireEvent.click(getByText("toggle"));
    fireEvent.mouseDown(getByTestId("inside"));
    expect(getByTestId("open-state").textContent).toBe("open");
  });
});
