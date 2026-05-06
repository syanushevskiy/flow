import { snapshot } from "valtio";
import type { ValtioPlugin } from "valtio-plugin";
import { emitLog, type FormattedOp } from "./render";
import type { Logger } from "./logger";

/* =========================================================================
 * valtio-plugin adapter.
 *
 * Use this entry when you already import `proxy` from `valtio-plugin` and
 * want the logger to plug into that ecosystem rather than using
 * `valtio`'s subscribe directly.
 *
 *   import { proxy } from "valtio-plugin";
 *   import { createLogger } from "valtio-logger";
 *   import { createLoggerPlugin } from "valtio-logger/plugin";
 *
 *   const logger = createLogger({ stores: {}, localStorageKey: "my-app" });
 *   const plugin = createLoggerPlugin({ logger });
 *   proxy.use(plugin);
 *
 *   export const toolState = proxy({ tool: "select" });
 *   plugin.register("toolState", toolState);
 *   // Do NOT also call logger.init() / logger.enable() — the plugin
 *   // captures mutations itself via valtio-plugin's beforeChange hook.
 *
 * The plugin accumulates mutations per state object and flushes on the
 * next microtask — restoring Redux-logger-style batched output even
 * though valtio-plugin's hooks fire synchronously per mutation.
 * ========================================================================= */

export interface LoggerPluginOptions<T extends Record<string, object>> {
  /** The logger instance produced by `createLogger`. Used for options + LS flags. */
  logger: Logger<T>;
  /** Plugin id. Defaults to `"valtio-logger"`. Must be unique across installed plugins. */
  id?: string;
}

export interface LoggerPlugin extends ValtioPlugin {
  /** Bind a name to a proxy so mutations on that proxy are labeled in the log. */
  register(name: string, state: object): void;
  /** Stop labeling the given name. */
  unregister(name: string): void;
}

interface PendingEntry {
  name: string;
  ops: FormattedOp[];
  prev: unknown;
}

export function createLoggerPlugin<T extends Record<string, object>>(
  opts: LoggerPluginOptions<T>,
): LoggerPlugin {
  const { logger, id = "valtio-logger" } = opts;

  const stateToName = new WeakMap<object, string>();
  const nameToState = new Map<string, object>();

  // Seed with stores already registered on the logger.
  for (const [name, state] of Object.entries(logger.stores as Record<string, object>)) {
    stateToName.set(state, name);
    nameToState.set(name, state);
  }

  const pending = new WeakMap<object, PendingEntry>();

  function flush(state: object): void {
    const entry = pending.get(state);
    if (!entry) return;
    pending.delete(state);
    emitLog(entry.name, entry.ops, entry.prev, snapshot(state), logger.getOptions());
  }

  const plugin: LoggerPlugin = {
    id,
    name: "valtio-logger",

    beforeChange(path, value, prevValue, state) {
      const name = stateToName.get(state);
      if (!name) return undefined;
      if (!logger.isEnabled(name as keyof T & string)) return undefined;

      let entry = pending.get(state);
      if (!entry) {
        entry = { name, ops: [], prev: snapshot(state) };
        pending.set(state, entry);
        queueMicrotask(() => flush(state));
      }
      entry.ops.push({
        op: "set",
        path: path.join("."),
        from: prevValue,
        to: value,
      });
      return undefined;
    },

    register(name: string, state: object): void {
      stateToName.set(state, name);
      nameToState.set(name, state);
    },

    unregister(name: string): void {
      const state = nameToState.get(name);
      if (!state) return;
      stateToName.delete(state);
      nameToState.delete(name);
    },
  };

  return plugin;
}
