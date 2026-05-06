import { afterEach, beforeEach, describe, expect, it, vi, type MockInstance } from "vitest";
import { proxy } from "valtio";
import {
  createLogger,
  DEFAULT_COLORS,
  diffFromOps,
  type ConsoleLike,
  type FormattedOp,
  type Logger,
} from "../";

/* Synthetic stores for generic tests — no app coupling. */
interface Tool {
  tool: "select" | "pan" | "connect";
  mode: "read" | "edit" | "submit";
}
interface Selection {
  selectedId: string | null;
}
interface FlowData {
  nodes: { id: string; data: Record<string, unknown> }[];
}

let tool: Tool;
let selection: Selection;
let flow: FlowData;
let logger: Logger<{ tool: Tool; selection: Selection; flow: FlowData }>;
let groupSpy: MockInstance;
let groupCall: MockInstance;
let logSpy: MockInstance;

async function flushValtio() {
  await Promise.resolve();
}

function mockConsole(): ConsoleLike & { calls: { method: string; args: unknown[] }[] } {
  const calls: { method: string; args: unknown[] }[] = [];
  const record =
    (method: string) =>
    (...args: unknown[]) => {
      calls.push({ method, args });
    };
  return {
    log: record("log"),
    info: record("info"),
    warn: record("warn"),
    error: record("error"),
    group: record("group"),
    groupCollapsed: record("groupCollapsed"),
    groupEnd: record("groupEnd"),
    calls,
  };
}

beforeEach(() => {
  localStorage.clear();
  tool = proxy<Tool>({ tool: "select", mode: "read" });
  selection = proxy<Selection>({ selectedId: null });
  flow = proxy<FlowData>({ nodes: [] });
  logger = createLogger({
    stores: { tool, selection, flow },
    localStorageKey: "test-logger",
  });
  groupSpy = vi.spyOn(console, "groupCollapsed").mockImplementation(() => {});
  groupCall = vi.spyOn(console, "group").mockImplementation(() => {});
  logSpy = vi.spyOn(console, "log").mockImplementation(() => {});
  vi.spyOn(console, "groupEnd").mockImplementation(() => {});
});

afterEach(() => {
  logger.disableAll();
  logger.reset();
  localStorage.clear();
  vi.restoreAllMocks();
});

describe("createLogger basics", () => {
  it("starts with no active subscribers", () => {
    expect(logger.active()).toEqual([]);
  });

  it("enable() adds a subscriber and mutations produce output", async () => {
    logger.enable("tool");
    tool.tool = "pan";
    await flushValtio();
    expect(groupSpy).toHaveBeenCalledOnce();
    const prev = logSpy.mock.calls.find((a) => a[0] === "%c prev state")?.[2];
    const next = logSpy.mock.calls.find((a) => a[0] === "%c next state")?.[2];
    expect(prev).toMatchObject({ tool: "select" });
    expect(next).toMatchObject({ tool: "pan" });
  });

  it("disable() stops further output", async () => {
    logger.enable("tool");
    logger.disable("tool");
    tool.tool = "pan";
    await flushValtio();
    expect(groupSpy).not.toHaveBeenCalled();
  });

  it("enable is idempotent", async () => {
    logger.enable("tool");
    logger.enable("tool");
    tool.tool = "pan";
    await flushValtio();
    expect(groupSpy).toHaveBeenCalledTimes(1);
  });

  it("batches multiple mutations from one tick into one entry", async () => {
    logger.enable("tool");
    tool.tool = "pan";
    tool.mode = "edit";
    await flushValtio();
    expect(groupSpy).toHaveBeenCalledTimes(1);
  });

  it("enableAll / disableAll cover every registered store", () => {
    logger.enableAll();
    expect(logger.active().sort()).toEqual(["flow", "selection", "tool"]);
    logger.disableAll();
    expect(logger.active()).toEqual([]);
  });

  it("emits delete ops without from/to", async () => {
    flow.nodes = [{ id: "a", data: { temp: 1 } }];
    logger.enable("flow");
    delete flow.nodes[0].data.temp;
    await flushValtio();
    const ops = logSpy.mock.calls.find((a) => a[0] === "%c ops       ")?.[2];
    const deleteOp = (ops as Array<Record<string, unknown>>).find((o) => o.op === "delete");
    expect(deleteOp).toBeDefined();
    expect(deleteOp).not.toHaveProperty("from");
  });
});

describe("localStorage + isEnabled", () => {
  it("returns false for every store when nothing is set", () => {
    expect(logger.isEnabled("tool")).toBe(false);
    expect(logger.isEnabled("selection")).toBe(false);
  });

  it("all=on enables every store", () => {
    localStorage.setItem("test-logger:all", "on");
    expect(logger.isEnabled("tool")).toBe(true);
    expect(logger.isEnabled("selection")).toBe(true);
  });

  it("all=off forces every store off regardless of per-store flags", () => {
    localStorage.setItem("test-logger:all", "off");
    localStorage.setItem("test-logger:tool", "on");
    expect(logger.isEnabled("tool")).toBe(false);
  });

  it("honours per-store flag when all is unset", () => {
    localStorage.setItem("test-logger:tool", "on");
    expect(logger.isEnabled("tool")).toBe(true);
    expect(logger.isEnabled("selection")).toBe(false);
  });

  it("custom localStorageKey prefix is respected", () => {
    const custom = createLogger({
      stores: { tool },
      localStorageKey: "other-prefix",
    });
    localStorage.setItem("other-prefix:tool", "on");
    expect(custom.isEnabled("tool")).toBe(true);
  });

  it("set() persists and applies", () => {
    logger.set("tool", true);
    expect(localStorage.getItem("test-logger:tool")).toBe("on");
    expect(logger.active()).toContain("tool");

    logger.set("tool", false);
    expect(localStorage.getItem("test-logger:tool")).toBe("off");
    expect(logger.active()).not.toContain("tool");
  });

  it('set("all", true) persists and subscribes every store', () => {
    logger.set("all", true);
    expect(localStorage.getItem("test-logger:all")).toBe("on");
    expect(logger.active().sort()).toEqual(["flow", "selection", "tool"]);
  });
});

describe("init()", () => {
  it("subscribes stores with per-store flag on", () => {
    localStorage.setItem("test-logger:tool", "on");
    localStorage.setItem("test-logger:selection", "on");
    logger.init();
    expect(logger.active().sort()).toEqual(["selection", "tool"]);
  });

  it("subscribes every store when all=on", () => {
    localStorage.setItem("test-logger:all", "on");
    logger.init();
    expect(logger.active().sort()).toEqual(["flow", "selection", "tool"]);
  });

  it("is idempotent", () => {
    localStorage.setItem("test-logger:tool", "on");
    logger.init();
    logger.init();
    expect(logger.active().filter((n) => n === "tool")).toHaveLength(1);
  });
});

describe("status()", () => {
  it("reports (unset) for unset keys and active subscribers", () => {
    logger.enable("tool");
    const s = logger.status();
    expect(s.all).toBe("(unset)");
    expect(s.perStore.tool).toBe("(unset)");
    expect(s.active).toContain("tool");
  });

  it("surfaces stored values", () => {
    localStorage.setItem("test-logger:all", "off");
    localStorage.setItem("test-logger:flow", "on");
    const s = logger.status();
    expect(s.all).toBe("off");
    expect(s.perStore.flow).toBe("on");
  });
});

describe("register()", () => {
  it("adds a store after creation and auto-enables when LS flag is on", () => {
    const extra = proxy({ x: 0 });
    localStorage.setItem("test-logger:extra", "on");
    logger.register("extra", extra);
    expect(logger.active()).toContain("extra");
  });

  it("registration without an LS flag does not auto-enable", () => {
    const extra = proxy({ x: 0 });
    logger.register("extra", extra);
    expect(logger.active()).not.toContain("extra");
  });
});

describe("configure()", () => {
  it("merges partial options", () => {
    logger.configure({ timestamp: false });
    expect(logger.getOptions().timestamp).toBe(false);
    expect(logger.getOptions().level).toBe("log");
    expect(logger.getOptions().diff).toBe(false);
  });

  it("partial colour overrides merge with defaults", () => {
    logger.configure({ colors: { title: "red" } });
    expect(logger.getOptions().colors.title).toBe("red");
    expect(logger.getOptions().colors.prevState).toBe(DEFAULT_COLORS.prevState);
  });

  it("reset() restores defaults", () => {
    logger.configure({ diff: true, level: "warn" });
    logger.reset();
    expect(logger.getOptions().diff).toBe(false);
    expect(logger.getOptions().level).toBe("log");
  });

  it("successive configure calls are additive", () => {
    logger.configure({ level: "info" });
    logger.configure({ diff: true });
    expect(logger.getOptions().level).toBe("info");
    expect(logger.getOptions().diff).toBe(true);
  });
});

describe("option: predicate", () => {
  it("skips rendering when predicate returns false", async () => {
    logger.configure({ predicate: (ctx) => ctx.name !== "tool" });
    logger.enable("tool");
    tool.tool = "pan";
    await flushValtio();
    expect(groupSpy).not.toHaveBeenCalled();
  });

  it("receives the full context", async () => {
    const received: Array<{ name: string; opsLen: number }> = [];
    logger.configure({
      predicate: (ctx) => {
        received.push({ name: ctx.name, opsLen: ctx.ops.length });
        return true;
      },
    });
    logger.enable("tool");
    tool.tool = "pan";
    await flushValtio();
    expect(received[0].name).toBe("tool");
    expect(received[0].opsLen).toBeGreaterThan(0);
  });
});

describe("option: collapsed", () => {
  it("collapsed=false uses console.group", async () => {
    logger.configure({ collapsed: false });
    logger.enable("tool");
    tool.tool = "pan";
    await flushValtio();
    expect(groupCall).toHaveBeenCalledTimes(1);
    expect(groupSpy).not.toHaveBeenCalled();
  });

  it("collapsed predicate is called with the context", async () => {
    const fn = vi.fn().mockReturnValue(true);
    logger.configure({ collapsed: fn });
    logger.enable("tool");
    tool.tool = "pan";
    await flushValtio();
    expect(fn).toHaveBeenCalledWith(
      expect.objectContaining({ name: "tool", ops: expect.any(Array) }),
    );
  });
});

describe("option: diff", () => {
  it("defaults to false (redux-logger parity)", () => {
    expect(logger.getOptions().diff).toBe(false);
  });

  it("renders an update diff entry", async () => {
    logger.configure({ diff: true });
    logger.enable("tool");
    tool.tool = "pan";
    await flushValtio();
    const diffCall = logSpy.mock.calls.find(
      (a) => typeof a[0] === "string" && (a[0] as string).startsWith("%c~"),
    );
    expect(diffCall).toBeDefined();
    expect(diffCall?.[0]).toContain("tool");
  });

  it("renders a remove diff entry", async () => {
    flow.nodes = [{ id: "a", data: { temp: 1 } }];
    logger.configure({ diff: true });
    logger.enable("flow");
    delete flow.nodes[0].data.temp;
    await flushValtio();
    const removeCall = logSpy.mock.calls.find(
      (a) => typeof a[0] === "string" && (a[0] as string).startsWith("%c-"),
    );
    expect(removeCall).toBeDefined();
  });

  it("diffPredicate suppresses the diff block", async () => {
    logger.configure({ diff: true, diffPredicate: () => false });
    logger.enable("tool");
    tool.tool = "pan";
    await flushValtio();
    expect(groupSpy).toHaveBeenCalledTimes(1); // only the main group
  });
});

describe("diffFromOps (unit)", () => {
  it("set with undefined prev → add", () => {
    expect(diffFromOps([{ op: "set", path: "a", from: undefined, to: 1 } as FormattedOp])).toEqual([
      { kind: "add", path: "a", to: 1 },
    ]);
  });

  it("set with defined prev → update", () => {
    expect(diffFromOps([{ op: "set", path: "a", from: 1, to: 2 } as FormattedOp])).toEqual([
      { kind: "update", path: "a", from: 1, to: 2 },
    ]);
  });

  it("delete → remove", () => {
    expect(diffFromOps([{ op: "delete", path: "a", value: 1 } as FormattedOp])).toEqual([
      { kind: "remove", path: "a", from: 1 },
    ]);
  });

  it("ignores unknown ops", () => {
    expect(diffFromOps([{ op: "resolve", path: "a" } as FormattedOp])).toEqual([]);
  });
});

describe("option: transformers", () => {
  it("stateTransformer reshapes prev/next", async () => {
    logger.configure({ stateTransformer: (s) => ({ redacted: true, type: typeof s }) });
    logger.enable("tool");
    tool.tool = "pan";
    await flushValtio();
    const prev = logSpy.mock.calls.find((a) => a[0] === "%c prev state")?.[2];
    const next = logSpy.mock.calls.find((a) => a[0] === "%c next state")?.[2];
    expect(prev).toEqual({ redacted: true, type: "object" });
    expect(next).toEqual({ redacted: true, type: "object" });
  });

  it("opsTransformer reshapes ops", async () => {
    logger.configure({ opsTransformer: (ops) => ops.map((o) => o.path) });
    logger.enable("tool");
    tool.tool = "pan";
    await flushValtio();
    const opsArg = logSpy.mock.calls.find((a) => a[0] === "%c ops       ")?.[2];
    expect(opsArg).toEqual(["tool"]);
  });

  it("errorTransformer reshapes render errors", async () => {
    const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});
    logger.configure({
      stateTransformer: () => {
        throw new Error("boom");
      },
      errorTransformer: (e) => ({ transformed: (e as Error).message }),
      logErrors: true,
    });
    logger.enable("tool");
    tool.tool = "pan";
    await flushValtio();
    expect(errorSpy).toHaveBeenCalledWith(
      expect.stringContaining("logger error"),
      expect.any(String),
      { transformed: "boom" },
    );
  });
});

describe("option: titleFormatter", () => {
  it("replaces the default header", async () => {
    logger.configure({
      titleFormatter: (ctx) => `CUSTOM[${ctx.name}::${ctx.actionName}]`,
    });
    logger.enable("tool");
    tool.tool = "pan";
    await flushValtio();
    expect(groupSpy).toHaveBeenCalledWith("CUSTOM[tool::SET tool]");
  });

  it("returning null falls back to the default", async () => {
    logger.configure({ titleFormatter: () => null });
    logger.enable("tool");
    tool.tool = "pan";
    await flushValtio();
    expect(groupSpy.mock.calls[0][0] as string).toContain("%cstore");
  });
});

describe("option: timestamp + level", () => {
  it("timestamp=false omits the @ segment", async () => {
    logger.configure({ timestamp: false });
    logger.enable("tool");
    tool.tool = "pan";
    await flushValtio();
    expect(groupSpy.mock.calls[0][0] as string).not.toContain("@");
  });

  it("level=info routes through console.info", async () => {
    const info = vi.spyOn(console, "info").mockImplementation(() => {});
    logger.configure({ level: "info" });
    logger.enable("tool");
    tool.tool = "pan";
    await flushValtio();
    expect(info).toHaveBeenCalledWith("%c prev state", expect.any(String), expect.any(Object));
  });

  it("falls back to logger.log when the requested level is missing", async () => {
    const stub = mockConsole();
    // @ts-expect-error intentional removal
    delete stub.info;
    logger.configure({ level: "info", logger: stub });
    logger.enable("tool");
    tool.tool = "pan";
    await flushValtio();
    expect(stub.calls.some((c) => c.method === "log")).toBe(true);
  });
});

describe("option: logger (injection)", () => {
  it("routes every call through the injected console", async () => {
    const stub = mockConsole();
    logger.configure({ logger: stub });
    logger.enable("tool");
    tool.tool = "pan";
    await flushValtio();
    const methods = stub.calls.map((c) => c.method);
    expect(methods).toContain("groupCollapsed");
    expect(methods).toContain("log");
    expect(methods).toContain("groupEnd");
    expect(groupSpy).not.toHaveBeenCalled();
  });
});

describe("option: logErrors", () => {
  it("catches render errors and emits a single console.error", async () => {
    const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});
    logger.configure({
      titleFormatter: () => {
        throw new Error("title-boom");
      },
      logErrors: true,
    });
    logger.enable("tool");
    tool.tool = "pan";
    await flushValtio();
    expect(errorSpy).toHaveBeenCalledTimes(1);
  });
});

describe("expose()", () => {
  it("installs an API object under the given key", () => {
    const host: Record<string, unknown> = {};
    logger.expose("my", host);
    expect(host.my).toBeDefined();
    const api = host.my as {
      on: (n?: string) => void;
      off: (n?: string) => void;
      status: () => { active: string[] };
    };
    api.on("tool");
    expect(api.status().active).toContain("tool");
    api.off("tool");
    expect(api.status().active).not.toContain("tool");
    api.on();
    expect(logger.active().length).toBe(3);
  });

  it("defaults to globalThis when no target is given", () => {
    logger.expose("__testGlobalLogger");
    expect((globalThis as Record<string, unknown>).__testGlobalLogger).toBeDefined();
    delete (globalThis as Record<string, unknown>).__testGlobalLogger;
  });
});
