import { describe, expect, it, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "../dialog";

describe("Dialog", () => {
  it("opens when trigger is clicked", () => {
    render(
      <Dialog>
        <DialogTrigger>open</DialogTrigger>
        <DialogContent>
          <DialogTitle>Hello</DialogTitle>
          <DialogDescription>desc</DialogDescription>
        </DialogContent>
      </Dialog>,
    );
    fireEvent.click(screen.getByText("open"));
    expect(screen.getByText("Hello")).toBeInTheDocument();
    expect(screen.getByText("desc")).toBeInTheDocument();
  });

  it("renders close button with sr-only label", () => {
    render(
      <Dialog defaultOpen>
        <DialogContent>
          <DialogTitle>t</DialogTitle>
        </DialogContent>
      </Dialog>,
    );
    expect(screen.getByText("Close")).toBeInTheDocument();
  });

  it("calls onOpenChange when controlled", () => {
    const onOpenChange = vi.fn();
    render(
      <Dialog open onOpenChange={onOpenChange}>
        <DialogContent>
          <DialogTitle>t</DialogTitle>
        </DialogContent>
      </Dialog>,
    );
    fireEvent.click(screen.getByText("Close"));
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });

  it("DialogHeader and DialogFooter merge consumer className", () => {
    const { container } = render(
      <div>
        <DialogHeader className="my-header">h</DialogHeader>
        <DialogFooter className="my-footer">f</DialogFooter>
      </div>,
    );
    expect(container.querySelector(".my-header")).toBeInTheDocument();
    expect(container.querySelector(".my-footer")).toBeInTheDocument();
  });

  it("DialogTitle and DialogDescription merge className", () => {
    render(
      <Dialog defaultOpen>
        <DialogContent>
          <DialogTitle className="my-title">T</DialogTitle>
          <DialogDescription className="my-desc">D</DialogDescription>
        </DialogContent>
      </Dialog>,
    );
    expect(screen.getByText("T").className).toContain("my-title");
    expect(screen.getByText("D").className).toContain("my-desc");
  });
});
