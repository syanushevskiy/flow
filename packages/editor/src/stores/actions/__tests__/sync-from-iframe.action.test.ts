import { beforeEach, describe, expect, it } from "vitest";
import type { FlowMessage } from "com.db.tws.xsight.flow.api";
import { flowState, resetFlow } from "../../flow.store";
import { toolState, resetTool } from "../../tool.store";
import { uiPrefsState, resetUiPrefs } from "../../ui-prefs.store";
import { syncFromIframe } from "../sync-from-iframe.action";

const baseMessage = (overrides: Partial<FlowMessage["payload"]> = {}): FlowMessage => ({
  type: "FLOW_DATA",
  payload: {
    data: {
      kind: "layout",
      nodes: [{ id: "a", type: "regular", position: { x: 0, y: 0 }, data: {} }],
    },
    ...overrides,
  },
});

beforeEach(() => {
  resetFlow();
  resetTool();
  resetUiPrefs();
});

describe("syncFromIframe", () => {
  it("hydrates flow nodes from the message data", () => {
    syncFromIframe(baseMessage());
    expect(flowState.nodes.map((n) => n.id)).toEqual(["a"]);
  });

  it("sets mode from data.mode when provided", () => {
    syncFromIframe(
      baseMessage({
        data: {
          kind: "layout",
          nodes: [],
          mode: "edit",
        },
      }),
    );
    expect(toolState.mode).toBe("edit");
  });

  it("falls back to mode=read when data.mode is missing", () => {
    toolState.mode = "submit";
    syncFromIframe(baseMessage());
    expect(toolState.mode).toBe("read");
  });

  it("applies config.toolbar when present", () => {
    syncFromIframe(
      baseMessage({
        config: { toolbar: { hideUndo: true } },
      }),
    );
    expect(toolState.toolbarConfig).toEqual({ hideUndo: true });
  });

  it("leaves toolbarConfig untouched when config.toolbar is absent", () => {
    toolState.toolbarConfig = { hideRedo: true };
    syncFromIframe(baseMessage({ config: {} }));
    expect(toolState.toolbarConfig).toEqual({ hideRedo: true });
  });

  it("resets darkMode to false when config.darkMode is omitted", () => {
    uiPrefsState.darkMode = true;
    syncFromIframe(baseMessage());
    expect(uiPrefsState.darkMode).toBe(false);
  });

  it("applies config.darkMode when provided", () => {
    syncFromIframe(baseMessage({ config: { darkMode: true } }));
    expect(uiPrefsState.darkMode).toBe(true);
  });

  it("resets ringType to null when config.ringType is omitted", () => {
    uiPrefsState.ringType = "inset";
    syncFromIframe(baseMessage());
    expect(uiPrefsState.ringType).toBeNull();
  });

  it("applies config.ringType when provided", () => {
    syncFromIframe(baseMessage({ config: { ringType: "inset" } }));
    expect(uiPrefsState.ringType).toBe("inset");
  });
});
