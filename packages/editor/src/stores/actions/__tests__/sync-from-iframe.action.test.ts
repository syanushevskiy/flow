import { beforeEach, describe, expect, it, vi } from "vitest";
import type { FlowDataMessage } from "com.db.tws.xsight.flow.api";
import { WAVE_SIZE } from "com.db.tws.xsight.flow.core";
import { flowState, resetFlow } from "../../flow.store";
import { toolState, resetTool } from "../../tool.store";
import { uiPrefsState, resetUiPrefs } from "../../ui-prefs.store";
import { layoutState, resetLayoutStore } from "../../layout.store";
import { syncFromIframe, resetSyncFromIframe } from "../sync-from-iframe.action";
import {
  DEFAULT_FLOW_CONFIG,
  resetFlowConfigDefaults,
  setFlowConfigDefaults,
} from "../../flow-config.defaults";

const baseMessage = (overrides: Partial<FlowDataMessage["payload"]> = {}): FlowDataMessage => ({
  type: "FLOW_DATA",
  payload: {
    data: {
      nodes: [{ id: "a", type: "regular", title: "A" }],
      edges: [],
    },
    ...overrides,
  },
});

beforeEach(() => {
  resetFlow();
  resetTool();
  resetUiPrefs();
  resetLayoutStore();
  resetFlowConfigDefaults();
  resetSyncFromIframe();
});

describe("syncFromIframe", () => {
  it("hydrates flow nodes from the message data", () => {
    syncFromIframe(baseMessage());
    expect(flowState.nodes.map((n) => n.id)).toEqual(["a"]);
  });

  it("sanitizes the payload: unknown node type → regular, endpoint-less edges dropped", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    syncFromIframe(
      baseMessage({
        data: {
          nodes: [
            { id: "a", type: "weird-type", title: "A" },
            { id: "b", type: "regular", title: "B" },
          ],
          edges: [
            { id: "ok", source: "a", target: "b" },
            { id: "bad", source: "", target: "b" },
          ],
        },
      }),
    );
    expect(flowState.nodes.find((n) => n.id === "a")?.type).toBe("regular");
    expect(flowState.edges.map((e) => e.id)).toEqual(["ok"]);
    warn.mockRestore();
  });

  it("sets mode from data.mode when provided", () => {
    syncFromIframe(
      baseMessage({
        data: {
          nodes: [],
          edges: [],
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

  it("falls back to DEFAULT_FLOW_CONFIG.darkMode when config.darkMode is omitted", () => {
    uiPrefsState.darkMode = true;
    syncFromIframe(baseMessage());
    expect(uiPrefsState.darkMode).toBe(DEFAULT_FLOW_CONFIG.darkMode);
  });

  it("applies config.darkMode when provided", () => {
    syncFromIframe(baseMessage({ config: { darkMode: true } }));
    expect(uiPrefsState.darkMode).toBe(true);
  });

  it("falls back to DEFAULT_FLOW_CONFIG.ringType when config.ringType is omitted", () => {
    uiPrefsState.ringType = "outer";
    syncFromIframe(baseMessage());
    expect(uiPrefsState.ringType).toBe(DEFAULT_FLOW_CONFIG.ringType);
  });

  it("applies config.ringType when provided", () => {
    syncFromIframe(baseMessage({ config: { ringType: "inset" } }));
    expect(uiPrefsState.ringType).toBe("inset");
  });

  it("falls back to DEFAULT_FLOW_CONFIG.direction when config.direction is omitted", () => {
    layoutState.direction = "vertical";
    syncFromIframe(baseMessage());
    expect(layoutState.direction).toBe(DEFAULT_FLOW_CONFIG.direction);
  });

  it("applies config.direction when provided", () => {
    syncFromIframe(baseMessage({ config: { direction: "vertical" } }));
    expect(layoutState.direction).toBe("vertical");
  });

  it("falls back to DEFAULT_FLOW_CONFIG.edgeRouting when config.edgeRouting is omitted", () => {
    layoutState.edgeRouting = "ORTHOGONAL";
    syncFromIframe(baseMessage());
    expect(layoutState.edgeRouting).toBe(DEFAULT_FLOW_CONFIG.edgeRouting);
  });

  it("applies config.edgeRouting when provided", () => {
    syncFromIframe(baseMessage({ config: { edgeRouting: "POLYLINE" } }));
    expect(layoutState.edgeRouting).toBe("POLYLINE");
  });

  it("falls back to DEFAULT_FLOW_CONFIG.cometAnimation when config.cometAnimation is omitted", () => {
    uiPrefsState.cometAnimation = false;
    syncFromIframe(baseMessage());
    expect(uiPrefsState.cometAnimation).toBe(DEFAULT_FLOW_CONFIG.cometAnimation);
  });

  it("applies config.cometAnimation when provided", () => {
    syncFromIframe(baseMessage({ config: { cometAnimation: false } }));
    expect(uiPrefsState.cometAnimation).toBe(false);
  });

  it("falls back to DEFAULT_FLOW_CONFIG.waveSize when config.waveSize is omitted", () => {
    // A size the user picked for the previous flow must not leak into this one.
    uiPrefsState.waveSize = 2;
    syncFromIframe(baseMessage());
    expect(uiPrefsState.waveSize).toBe(DEFAULT_FLOW_CONFIG.waveSize);
  });

  it("applies config.waveSize when provided", () => {
    syncFromIframe(baseMessage({ config: { waveSize: 1.2 } }));
    expect(uiPrefsState.waveSize).toBe(1.2);
  });

  it("clamps an out-of-range config.waveSize instead of rejecting the document", () => {
    syncFromIframe(baseMessage({ config: { waveSize: 99 } }));
    expect(uiPrefsState.waveSize).toBe(WAVE_SIZE.max);
    expect(flowState.nodes.map((n) => n.id)).toEqual(["a"]);
  });

  it("uses a host-overridden default wave size", () => {
    setFlowConfigDefaults({ waveSize: 0.5 });
    syncFromIframe(baseMessage());
    expect(uiPrefsState.waveSize).toBe(0.5);
  });

  it("respects host-overridden defaults via setFlowConfigDefaults", () => {
    // Host configures the editor with different fallbacks (e.g. orthogonal
    // + outer baseline). A FlowDocument without config should pick those
    // up instead of the built-ins.
    setFlowConfigDefaults({ edgeRouting: "ORTHOGONAL", ringType: "outer" });
    syncFromIframe(baseMessage());
    expect(layoutState.edgeRouting).toBe("ORTHOGONAL");
    expect(uiPrefsState.ringType).toBe("outer");
    // Fields not overridden still come from built-in DEFAULT_FLOW_CONFIG.
    expect(layoutState.direction).toBe(DEFAULT_FLOW_CONFIG.direction);
    expect(uiPrefsState.darkMode).toBe(DEFAULT_FLOW_CONFIG.darkMode);
  });

  it("per-load config still wins over host-overridden defaults", () => {
    setFlowConfigDefaults({ edgeRouting: "ORTHOGONAL" });
    syncFromIframe(baseMessage({ config: { edgeRouting: "POLYLINE" } }));
    expect(layoutState.edgeRouting).toBe("POLYLINE");
  });

  it("partial config: provided fields win, omitted ones fall back to defaults", () => {
    // Pre-set everything to non-default values so we can prove the
    // partial config wins for darkMode but the other three fall back to
    // DEFAULT_FLOW_CONFIG (not stale uiPrefs/layoutState).
    uiPrefsState.darkMode = false;
    uiPrefsState.ringType = "outer";
    layoutState.direction = "vertical";
    layoutState.edgeRouting = "ORTHOGONAL";

    syncFromIframe(baseMessage({ config: { darkMode: true } }));

    expect(uiPrefsState.darkMode).toBe(true); // from config
    expect(uiPrefsState.ringType).toBe(DEFAULT_FLOW_CONFIG.ringType); // from defaults
    expect(layoutState.direction).toBe(DEFAULT_FLOW_CONFIG.direction); // from defaults
    expect(layoutState.edgeRouting).toBe(DEFAULT_FLOW_CONFIG.edgeRouting); // from defaults
  });
});
