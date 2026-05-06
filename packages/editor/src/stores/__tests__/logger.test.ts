import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { setTool, toolState } from "../tool.store";
import { selectionState, selectNode } from "../selection.store";
import { flowState, resetFlow } from "../flow.store";
import { resetEditor } from "../reset-editor";
import {
  configureFlowLogger,
  disableAllLoggers,
  enableAllLoggers,
  enableLogger,
  flowLogger,
  getActiveLoggers,
  getLoggerStatus,
  initFlowLogger,
  LOGGER_STORES,
  resetFlowLoggerConfig,
  setLoggerEnabled,
  type FlowLoggerApi,
} from "../logger";

/* =========================================================================
 * Editor-specific logger tests. Generic mechanics (options, predicates,
 * diff, transformers, localStorage) live in the valtio-logger package's
 * own test suite. These tests only verify:
 *   - the six editor stores are wired under their expected names
 *   - initFlowLogger + window.flowLogger preserve the legacy API
 *   - mutations on the real editor stores produce labeled log entries
 * ========================================================================= */

async function flushValtio() {
  await Promise.resolve();
}

beforeEach(() => {
  resetEditor();
  resetFlow();
  localStorage.clear();
  disableAllLoggers();
  resetFlowLoggerConfig();
  vi.spyOn(console, "groupCollapsed").mockImplementation(() => {});
  vi.spyOn(console, "log").mockImplementation(() => {});
  vi.spyOn(console, "groupEnd").mockImplementation(() => {});
});

afterEach(() => {
  disableAllLoggers();
  resetFlowLoggerConfig();
  localStorage.clear();
  vi.restoreAllMocks();
  delete (window as Window & { flowLogger?: FlowLoggerApi }).flowLogger;
});

describe("editor store registry", () => {
  it("registers the six expected stores", () => {
    expect(LOGGER_STORES.slice().sort()).toEqual(
      [
        "toolState",
        "selectionState",
        "uiPrefsState",
        "editModeState",
        "flowState",
        "historyState",
      ].sort(),
    );
  });
});

describe("wrapper exports delegate to the underlying logger", () => {
  it("enableLogger + disableAllLoggers subscribe and unsubscribe", () => {
    enableLogger("toolState");
    expect(getActiveLoggers()).toContain("toolState");
    disableAllLoggers();
    expect(getActiveLoggers()).toEqual([]);
  });

  it("setLoggerEnabled persists to localStorage with the flow-logger prefix", () => {
    setLoggerEnabled("toolState", true);
    expect(localStorage.getItem("flow-logger:toolState")).toBe("on");
    setLoggerEnabled("toolState", false);
    expect(localStorage.getItem("flow-logger:toolState")).toBe("off");
  });

  it("getLoggerStatus surfaces the flow-logger:<name> flags", () => {
    localStorage.setItem("flow-logger:all", "on");
    localStorage.setItem("flow-logger:toolState", "on");
    const s = getLoggerStatus();
    expect(s.all).toBe("on");
    expect(s.perStore.toolState).toBe("on");
  });

  it("configureFlowLogger + resetFlowLoggerConfig go through the logger instance", () => {
    configureFlowLogger({ diff: true });
    expect(flowLogger.getOptions().diff).toBe(true);
    resetFlowLoggerConfig();
    expect(flowLogger.getOptions().diff).toBe(false);
  });
});

describe("real editor stores log under their registered names", () => {
  it("toolState.tool change logs with from=select to=pan", async () => {
    const logSpy = vi.spyOn(console, "log");
    enableLogger("toolState");
    setTool("pan");
    await flushValtio();
    const ops = logSpy.mock.calls.find((a) => a[0] === "%c ops       ")?.[2];
    expect(ops).toEqual([expect.objectContaining({ path: "tool", from: "select", to: "pan" })]);
    expect(toolState.tool).toBe("pan");
  });

  it("selectionState.selectedNodeId change is captured", async () => {
    const logSpy = vi.spyOn(console, "log");
    enableLogger("selectionState");
    selectNode("node-1");
    await flushValtio();
    const next = logSpy.mock.calls.find((a) => a[0] === "%c next state")?.[2];
    expect(next).toMatchObject({ selectedNodeId: "node-1" });
    expect(selectionState.selectedNodeId).toBe("node-1");
  });

  it("flowState mutations are captured when enableAll is used", async () => {
    const groupSpy = vi.spyOn(console, "groupCollapsed");
    enableAllLoggers();
    flowState.nodes = [{ id: "a", type: "regular", position: { x: 0, y: 0 }, data: {} }];
    await flushValtio();
    expect(groupSpy).toHaveBeenCalled();
  });
});

describe("initFlowLogger integration", () => {
  it("subscribes stores whose flow-logger:<name> flag is on", () => {
    localStorage.setItem("flow-logger:toolState", "on");
    localStorage.setItem("flow-logger:selectionState", "on");
    initFlowLogger();
    expect(getActiveLoggers().sort()).toEqual(["selectionState", "toolState"]);
  });

  it("subscribes every store when flow-logger:all is on", () => {
    localStorage.setItem("flow-logger:all", "on");
    initFlowLogger();
    expect(getActiveLoggers().slice().sort()).toEqual([...LOGGER_STORES].slice().sort());
  });

  it("installs window.flowLogger with on/off/status/configure/reset", () => {
    initFlowLogger();
    const api = (window as Window & { flowLogger?: FlowLoggerApi }).flowLogger;
    expect(api).toBeDefined();
    expect(typeof api?.on).toBe("function");
    expect(typeof api?.off).toBe("function");
    expect(typeof api?.status).toBe("function");
    expect(typeof api?.configure).toBe("function");
    expect(typeof api?.reset).toBe("function");
  });

  it("initFlowLogger(options) applies options before subscribing", () => {
    initFlowLogger({ diff: true, level: "warn" });
    expect(flowLogger.getOptions().diff).toBe(true);
    expect(flowLogger.getOptions().level).toBe("warn");
  });

  it("window.flowLogger.on('toolState') flips the flow-logger:toolState flag", () => {
    initFlowLogger();
    const api = (window as Window & { flowLogger?: FlowLoggerApi }).flowLogger!;
    api.on("toolState");
    expect(localStorage.getItem("flow-logger:toolState")).toBe("on");
    expect(getActiveLoggers()).toContain("toolState");
  });

  it("is idempotent", () => {
    localStorage.setItem("flow-logger:toolState", "on");
    initFlowLogger();
    initFlowLogger();
    expect(getActiveLoggers().filter((n) => n === "toolState")).toHaveLength(1);
  });
});
