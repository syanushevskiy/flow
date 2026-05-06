import { afterEach, beforeEach, describe, expect, it, vi, type MockInstance } from "vitest";
import { proxy } from "valtio-plugin";
import { createLogger } from "../logger";
import { createLoggerPlugin } from "../plugin";

/* =========================================================================
 * Plugin-adapter tests. Exercises the valtio-plugin integration path —
 * proxies created with `valtio-plugin`'s factory, mutations captured via
 * beforeChange, batched per microtask, rendered through the same pipeline.
 * ========================================================================= */

async function flushValtio() {
  // Two microtasks because the plugin defers flush via queueMicrotask and
  // valtio itself also schedules asynchronously.
  await Promise.resolve();
  await Promise.resolve();
}

interface Counter {
  count: number;
  label: string;
}

let logger: ReturnType<typeof createLogger<{ counter: Counter }>>;
let groupSpy: MockInstance;
let logSpy: MockInstance;
let counter: Counter;

beforeEach(() => {
  localStorage.clear();
  proxy.clearPlugins();
  counter = proxy({ count: 0, label: "n" });
  logger = createLogger({
    stores: { counter },
    localStorageKey: "plugin-test",
  });
  groupSpy = vi.spyOn(console, "groupCollapsed").mockImplementation(() => {});
  logSpy = vi.spyOn(console, "log").mockImplementation(() => {});
  vi.spyOn(console, "groupEnd").mockImplementation(() => {});
});

afterEach(() => {
  proxy.clearPlugins();
  logger.disableAll();
  logger.reset();
  localStorage.clear();
  vi.restoreAllMocks();
});

describe("createLoggerPlugin", () => {
  it("returns a valtio plugin with an id and the beforeChange hook", () => {
    const plugin = createLoggerPlugin({ logger });
    expect(plugin.id).toBe("valtio-logger");
    expect(typeof plugin.beforeChange).toBe("function");
  });

  it("respects a custom plugin id", () => {
    const plugin = createLoggerPlugin({ logger, id: "my-logger" });
    expect(plugin.id).toBe("my-logger");
  });
});

describe("plugin captures mutations for enabled stores", () => {
  it("logs after a mutation when the store is flagged on", async () => {
    localStorage.setItem("plugin-test:counter", "on");
    proxy.use(createLoggerPlugin({ logger }));
    counter.count = 1;
    await flushValtio();
    expect(groupSpy).toHaveBeenCalledOnce();
    const prev = logSpy.mock.calls.find((a) => a[0] === "%c prev state")?.[2];
    const next = logSpy.mock.calls.find((a) => a[0] === "%c next state")?.[2];
    expect(prev).toMatchObject({ count: 0 });
    expect(next).toMatchObject({ count: 1 });
  });

  it("does not log when the store flag is off", async () => {
    proxy.use(createLoggerPlugin({ logger }));
    counter.count = 1;
    await flushValtio();
    expect(groupSpy).not.toHaveBeenCalled();
  });

  it("does not log for a state object that is not registered", async () => {
    localStorage.setItem("plugin-test:all", "on");
    proxy.use(createLoggerPlugin({ logger }));
    const other = proxy({ x: 0 });
    other.x = 42;
    await flushValtio();
    expect(groupSpy).not.toHaveBeenCalled();
  });
});

describe("plugin batches multiple mutations in one tick", () => {
  it("emits a single log entry for two mutations in the same tick", async () => {
    localStorage.setItem("plugin-test:all", "on");
    proxy.use(createLoggerPlugin({ logger }));
    counter.count = 1;
    counter.label = "one";
    await flushValtio();
    expect(groupSpy).toHaveBeenCalledTimes(1);
    const ops = logSpy.mock.calls.find((a) => a[0] === "%c ops       ")?.[2];
    expect(Array.isArray(ops)).toBe(true);
    expect((ops as unknown[]).length).toBe(2);
  });

  it("separate ticks produce separate log entries", async () => {
    localStorage.setItem("plugin-test:all", "on");
    proxy.use(createLoggerPlugin({ logger }));
    counter.count = 1;
    await flushValtio();
    counter.label = "later";
    await flushValtio();
    expect(groupSpy).toHaveBeenCalledTimes(2);
  });
});

describe("plugin respects logger options", () => {
  it("honours configureFlowLogger-style diff option", async () => {
    localStorage.setItem("plugin-test:all", "on");
    logger.configure({ diff: true });
    proxy.use(createLoggerPlugin({ logger }));
    counter.count = 1;
    await flushValtio();
    const updateCall = logSpy.mock.calls.find(
      (a) => typeof a[0] === "string" && (a[0] as string).startsWith("%c~"),
    );
    expect(updateCall).toBeDefined();
  });

  it("honours custom logger option", async () => {
    const stub = {
      log: vi.fn(),
      info: vi.fn(),
      warn: vi.fn(),
      error: vi.fn(),
      group: vi.fn(),
      groupCollapsed: vi.fn(),
      groupEnd: vi.fn(),
    };
    localStorage.setItem("plugin-test:all", "on");
    logger.configure({ logger: stub });
    proxy.use(createLoggerPlugin({ logger }));
    counter.count = 1;
    await flushValtio();
    expect(stub.groupCollapsed).toHaveBeenCalledTimes(1);
    expect(groupSpy).not.toHaveBeenCalled();
  });
});

describe("plugin.register / plugin.unregister", () => {
  it("late-registered stores are logged once their flag is on", async () => {
    localStorage.setItem("plugin-test:extra", "on");
    const plugin = createLoggerPlugin({ logger });
    proxy.use(plugin);
    const extra = proxy({ v: 0 });
    plugin.register("extra", extra);
    extra.v = 5;
    await flushValtio();
    expect(groupSpy).toHaveBeenCalledOnce();
    const next = logSpy.mock.calls.find((a) => a[0] === "%c next state")?.[2];
    expect(next).toMatchObject({ v: 5 });
  });

  it("unregister() stops labeling the given name", async () => {
    localStorage.setItem("plugin-test:extra", "on");
    const plugin = createLoggerPlugin({ logger });
    proxy.use(plugin);
    const extra = proxy({ v: 0 });
    plugin.register("extra", extra);
    plugin.unregister("extra");
    extra.v = 5;
    await flushValtio();
    expect(groupSpy).not.toHaveBeenCalled();
  });

  it("unregister is a no-op for an unknown name", () => {
    const plugin = createLoggerPlugin({ logger });
    expect(() => plugin.unregister("nope")).not.toThrow();
  });
});
