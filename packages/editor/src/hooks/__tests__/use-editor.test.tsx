import { beforeEach, describe, expect, it } from "vitest";
import { act, renderHook } from "@testing-library/react";
import { useEditor } from "../use-editor";
import { resetEditor } from "../../stores/reset-editor";

beforeEach(() => {
  resetEditor();
});

describe("useEditor", () => {
  it("returns default state", () => {
    const { result } = renderHook(() => useEditor());
    expect(result.current.tool).toBe("select");
    expect(result.current.mode).toBe("read");
    expect(result.current.darkMode).toBe(false);
    expect(result.current.ringType).toBeNull();
    expect(result.current.selectedNodeId).toBeNull();
    expect(result.current.expandedPanels).toEqual(["properties"]);
  });

  it("setTool updates the returned tool", async () => {
    const { result } = renderHook(() => useEditor());
    await act(async () => {
      result.current.setTool("pan");
      await Promise.resolve();
    });
    expect(result.current.tool).toBe("pan");
  });

  it("setMode updates the returned mode", async () => {
    const { result } = renderHook(() => useEditor());
    await act(async () => {
      result.current.setMode("edit");
      await Promise.resolve();
    });
    expect(result.current.mode).toBe("edit");
  });

  it("selectNode updates selectedNodeId", async () => {
    const { result } = renderHook(() => useEditor());
    await act(async () => {
      result.current.selectNode("n1");
      await Promise.resolve();
    });
    expect(result.current.selectedNodeId).toBe("n1");
  });

  it("togglePanel toggles expansion", async () => {
    const { result } = renderHook(() => useEditor());
    await act(async () => {
      result.current.togglePanel("properties");
      await Promise.resolve();
    });
    expect(result.current.expandedPanels).toEqual([]);
    await act(async () => {
      result.current.togglePanel("properties");
      await Promise.resolve();
    });
    expect(result.current.expandedPanels).toEqual(["properties"]);
  });
});
