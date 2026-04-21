import { describe, expect, it } from "vitest";
import { toolState, setTool, setMode, setPreviousMode, setToolbarConfig } from "../tool.store";
import { selectionState, selectNode } from "../selection.store";
import { uiPrefsState, setDarkMode, setRingType, togglePanel } from "../ui-prefs.store";
import { editModeState, setEditSnapshot, setEditingNode } from "../edit-mode.store";
import { resetEditor } from "../reset-editor";

describe("resetEditor", () => {
  it("restores all four stores to their defaults", () => {
    setTool("pan");
    setMode("edit");
    setPreviousMode("read");
    setToolbarConfig({ hideUndo: true });
    selectNode("node-1");
    setDarkMode(true);
    setRingType("inset");
    togglePanel("layers");
    setEditSnapshot({
      nodes: [],
      edges: [],
      viewport: { x: 0, y: 0, zoom: 1 },
    });
    setEditingNode("node-1", "title");

    resetEditor();

    expect(toolState).toMatchObject({
      tool: "select",
      mode: "read",
      previousMode: null,
      toolbarConfig: {},
    });
    expect(selectionState.selectedNodeId).toBeNull();
    expect(uiPrefsState).toMatchObject({
      darkMode: false,
      ringType: null,
      expandedPanels: ["properties"],
    });
    expect(editModeState).toMatchObject({
      editSnapshot: null,
      editingNodeId: null,
      editingField: null,
    });
  });
});
