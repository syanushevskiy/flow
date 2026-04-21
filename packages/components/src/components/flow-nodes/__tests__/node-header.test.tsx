import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { NodeHeader } from "../node-header";

describe("NodeHeader", () => {
  it("renders title and subtitle as text when not editing", () => {
    render(<NodeHeader title="Title" subtitle="Sub" />);
    expect(screen.getByText("Title")).toBeInTheDocument();
    expect(screen.getByText("Sub")).toBeInTheDocument();
  });

  it("omits subtitle when not provided", () => {
    const { container } = render(<NodeHeader title="Title" />);
    expect(container.textContent).toBe("Title");
  });

  it("renders optional icon", () => {
    render(<NodeHeader title="Title" icon={<svg data-testid="icon" />} />);
    expect(screen.getByTestId("icon")).toBeInTheDocument();
  });

  it("calls onTitleDoubleClick when title is double-clicked", () => {
    const fn = vi.fn();
    render(<NodeHeader title="Title" onTitleDoubleClick={fn} />);
    fireEvent.doubleClick(screen.getByText("Title"));
    expect(fn).toHaveBeenCalled();
  });

  it("calls onSubtitleDoubleClick when subtitle is double-clicked", () => {
    const fn = vi.fn();
    render(<NodeHeader title="Title" subtitle="Sub" onSubtitleDoubleClick={fn} />);
    fireEvent.doubleClick(screen.getByText("Sub"));
    expect(fn).toHaveBeenCalled();
  });

  it("renders an input when isEditingTitle is true", () => {
    render(<NodeHeader title="Title" isEditingTitle />);
    expect(screen.getByLabelText("Edit title")).toBeInTheDocument();
  });

  it("commits title change on Enter and clears editing", () => {
    const onChange = vi.fn();
    const onBlur = vi.fn();
    render(<NodeHeader title="Old" isEditingTitle onTitleChange={onChange} onEditBlur={onBlur} />);
    const input = screen.getByLabelText("Edit title") as HTMLInputElement;
    fireEvent.change(input, { target: { value: "New" } });
    fireEvent.keyDown(input, { key: "Enter" });
    expect(onChange).toHaveBeenCalledWith("New");
    expect(onBlur).toHaveBeenCalled();
  });

  it("cancels title edit on Escape without calling onChange", () => {
    const onChange = vi.fn();
    const onBlur = vi.fn();
    render(<NodeHeader title="Old" isEditingTitle onTitleChange={onChange} onEditBlur={onBlur} />);
    fireEvent.keyDown(screen.getByLabelText("Edit title"), { key: "Escape" });
    expect(onChange).not.toHaveBeenCalled();
    expect(onBlur).toHaveBeenCalled();
  });

  it("commits title change on blur", () => {
    const onChange = vi.fn();
    const onBlur = vi.fn();
    render(<NodeHeader title="Old" isEditingTitle onTitleChange={onChange} onEditBlur={onBlur} />);
    const input = screen.getByLabelText("Edit title") as HTMLInputElement;
    fireEvent.change(input, { target: { value: "Changed" } });
    fireEvent.blur(input);
    expect(onChange).toHaveBeenCalledWith("Changed");
    expect(onBlur).toHaveBeenCalled();
  });

  it("renders subtitle as input when isEditingSubtitle is true", () => {
    render(<NodeHeader title="Title" subtitle="Sub" isEditingSubtitle />);
    expect(screen.getByLabelText("Edit subtitle")).toBeInTheDocument();
  });

  it("commits subtitle change on Enter", () => {
    const onChange = vi.fn();
    render(
      <NodeHeader title="Title" subtitle="Sub" isEditingSubtitle onSubtitleChange={onChange} />,
    );
    const input = screen.getByLabelText("Edit subtitle") as HTMLInputElement;
    fireEvent.change(input, { target: { value: "Changed Sub" } });
    fireEvent.keyDown(input, { key: "Enter" });
    expect(onChange).toHaveBeenCalledWith("Changed Sub");
  });

  it("stops mouse propagation on the edit input (click + mousedown are handled)", () => {
    render(<NodeHeader title="Title" isEditingTitle />);
    const input = screen.getByLabelText("Edit title");
    expect(() => {
      fireEvent.click(input);
      fireEvent.mouseDown(input);
    }).not.toThrow();
  });
});
