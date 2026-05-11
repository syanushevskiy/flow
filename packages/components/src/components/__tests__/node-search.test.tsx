import { describe, expect, it, vi } from "vitest";
import { render, screen, act, fireEvent } from "@testing-library/react";
import { renderHook } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { ReactFlowProvider } from "@xyflow/react";
import type { ReactNode } from "react";
import { NodeSearch, NodeSearchDialog, useNodeSearchDialog } from "../node-search";

const wrapper = ({ children }: { children: ReactNode }) => (
  <ReactFlowProvider
    initialNodes={[
      { id: "n1", position: { x: 0, y: 0 }, data: { title: "Alpha" } },
      { id: "n2", position: { x: 0, y: 0 }, data: { title: "Beta" } },
      { id: "n3", position: { x: 0, y: 0 }, data: {} },
    ]}
  >
    {children}
  </ReactFlowProvider>
);

describe("NodeSearch", () => {
  it("filters nodes by data.title (case-insensitive)", async () => {
    const user = userEvent.setup();
    render(<NodeSearch />, { wrapper });
    const input = screen.getByPlaceholderText("Search nodes...");
    await user.type(input, "alp");
    expect(await screen.findByText("Alpha")).toBeInTheDocument();
    expect(screen.queryByText("Beta")).not.toBeInTheDocument();
  });

  it("falls back to node.id when data.title is missing", async () => {
    const user = userEvent.setup();
    render(<NodeSearch />, { wrapper });
    await user.type(screen.getByPlaceholderText("Search nodes..."), "n3");
    expect(await screen.findByText("n3")).toBeInTheDocument();
  });

  it("calls custom onSearch when provided", async () => {
    const onSearch = vi.fn(() => []);
    const user = userEvent.setup();
    render(<NodeSearch onSearch={onSearch} />, { wrapper });
    await user.type(screen.getByPlaceholderText("Search nodes..."), "x");
    expect(onSearch).toHaveBeenCalledWith("x");
  });

  it("calls custom onSelectNode when an item is selected", async () => {
    const onSelectNode = vi.fn();
    const user = userEvent.setup();
    render(<NodeSearch onSelectNode={onSelectNode} />, { wrapper });
    await user.type(screen.getByPlaceholderText("Search nodes..."), "alpha");
    fireEvent.click(await screen.findByText("Alpha"));
    expect(onSelectNode).toHaveBeenCalled();
    expect(onSelectNode.mock.calls[0][0].id).toBe("n1");
  });

  it("shows empty state when no matches", async () => {
    const user = userEvent.setup();
    render(<NodeSearch />, { wrapper });
    await user.type(screen.getByPlaceholderText("Search nodes..."), "zzzzzz");
    expect(await screen.findByText(/No results found/)).toBeInTheDocument();
  });
});

describe("NodeSearchDialog", () => {
  it("renders sr-only accessible title", () => {
    render(<NodeSearchDialog open onOpenChange={() => {}} title="Find a node" />, { wrapper });
    const title = screen.getByText("Find a node");
    expect(title.className).toContain("sr-only");
  });

  it("uses default title when none provided", () => {
    render(<NodeSearchDialog open onOpenChange={() => {}} />, { wrapper });
    expect(screen.getByText("Node Search")).toBeInTheDocument();
  });

  it("calls onOpenChange when dismissed", () => {
    const onOpenChange = vi.fn();
    render(<NodeSearchDialog open onOpenChange={onOpenChange} />, { wrapper });
    fireEvent.keyDown(document.body, { key: "Escape" });
    expect(onOpenChange).toHaveBeenCalled();
  });
});

describe("useNodeSearchDialog", () => {
  it("starts closed", () => {
    const { result } = renderHook(() => useNodeSearchDialog());
    expect(result.current.open).toBe(false);
  });

  it("toggles open on Cmd+K", () => {
    const { result } = renderHook(() => useNodeSearchDialog());
    act(() => {
      window.dispatchEvent(new KeyboardEvent("keydown", { key: "k", metaKey: true }));
    });
    expect(result.current.open).toBe(true);
    act(() => {
      window.dispatchEvent(new KeyboardEvent("keydown", { key: "k", metaKey: true }));
    });
    expect(result.current.open).toBe(false);
  });

  it("toggles open on Ctrl+K", () => {
    const { result } = renderHook(() => useNodeSearchDialog());
    act(() => {
      window.dispatchEvent(new KeyboardEvent("keydown", { key: "K", ctrlKey: true }));
    });
    expect(result.current.open).toBe(true);
  });

  it("ignores Cmd+K when target is an input", () => {
    const input = document.createElement("input");
    document.body.appendChild(input);
    const { result } = renderHook(() => useNodeSearchDialog());
    act(() => {
      input.dispatchEvent(new KeyboardEvent("keydown", { key: "k", metaKey: true, bubbles: true }));
    });
    expect(result.current.open).toBe(false);
    document.body.removeChild(input);
  });

  it("ignores Cmd+K when target is a textarea", () => {
    const ta = document.createElement("textarea");
    document.body.appendChild(ta);
    const { result } = renderHook(() => useNodeSearchDialog());
    act(() => {
      ta.dispatchEvent(new KeyboardEvent("keydown", { key: "k", metaKey: true, bubbles: true }));
    });
    expect(result.current.open).toBe(false);
    document.body.removeChild(ta);
  });

  it("ignores Cmd+K when target is contenteditable", () => {
    const div = document.createElement("div");
    div.setAttribute("contenteditable", "true");
    document.body.appendChild(div);
    const { result } = renderHook(() => useNodeSearchDialog());
    act(() => {
      div.dispatchEvent(new KeyboardEvent("keydown", { key: "k", metaKey: true, bubbles: true }));
    });
    expect(result.current.open).toBe(false);
    document.body.removeChild(div);
  });

  it("setter from onOpenChange controls state", () => {
    const { result } = renderHook(() => useNodeSearchDialog());
    act(() => result.current.onOpenChange(true));
    expect(result.current.open).toBe(true);
  });

  it("ignores other keys", () => {
    const { result } = renderHook(() => useNodeSearchDialog());
    act(() => {
      window.dispatchEvent(new KeyboardEvent("keydown", { key: "j", metaKey: true }));
    });
    expect(result.current.open).toBe(false);
  });
});
