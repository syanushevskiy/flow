import { snapshot, subscribe } from "valtio";
import {
  buildDefaultOptions,
  emitLog,
  formatOps,
  mergeOptions,
  type LoggerOptions,
  type ResolvedLoggerOptions,
  type ValtioOp,
} from "./render";

/* =========================================================================
 * Subscribe-based logger core. Works with any existing valtio proxy —
 * no need to wrap proxy creation. Groups mutations per microtask tick
 * (valtio's natural batching).
 * ========================================================================= */

const DEFAULT_LS_PREFIX = "valtio-logger";

export interface CreateLoggerOptions<T extends Record<string, object>> extends LoggerOptions {
  /** Map of store name → valtio proxy. Names are what appear in the log header. */
  stores: T;
  /**
   * Prefix for localStorage keys. Given prefix `"my-app"` this package reads:
   *   - `my-app:all` — global on/off override
   *   - `my-app:<storeName>` — per-store on/off
   * Defaults to `"valtio-logger"`.
   */
  localStorageKey?: string;
}

export interface LoggerStatus<Name extends string = string> {
  all: string;
  perStore: Record<Name, string>;
  active: Name[];
}

export interface Logger<T extends Record<string, object>> {
  /** Subscribe every store whose localStorage flag is `"on"` (or `all=on`). */
  init(): void;
  /** Subscribe one store. Idempotent. */
  enable(name: keyof T & string): void;
  /** Unsubscribe one store. */
  disable(name: keyof T & string): void;
  /** Subscribe every store. */
  enableAll(): void;
  /** Unsubscribe every store. */
  disableAll(): void;
  /** Persist a choice to localStorage and apply it. `target` may be `"all"`. */
  set(target: (keyof T & string) | "all", enabled: boolean): void;
  /** Whether the localStorage flags would enable this store on init. */
  isEnabled(name: keyof T & string): boolean;
  /** Names of currently-subscribed stores. */
  active(): (keyof T & string)[];
  /** Inspect localStorage values and active subscriptions. */
  status(): LoggerStatus<keyof T & string>;
  /** Merge options. Later calls are additive; reset() restores defaults. */
  configure(options: LoggerOptions): void;
  /** Restore every option to its default value. */
  reset(): void;
  /** Current fully-resolved options (read-only). */
  getOptions(): Readonly<ResolvedLoggerOptions>;
  /** Register a store after creation. Useful with the plugin adapter. */
  register(name: keyof T & string, proxy: object): void;
  /**
   * Install a browser-console API on the given global (defaults to `window`).
   * Exposes `on`, `off`, `status`, `configure`, `reset`, `stores`.
   */
  expose(key: string, target?: object): void;
  /** The store registry. */
  readonly stores: T;
}

export interface FlowLoggerApi {
  on: (name?: string) => void;
  off: (name?: string) => void;
  status: () => LoggerStatus;
  configure: (options: LoggerOptions) => void;
  reset: () => void;
  stores: readonly string[];
}

function readLocalStorageValue(key: string): string | null {
  if (typeof localStorage === "undefined") return null;
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

function writeLocalStorageValue(key: string, value: "on" | "off"): void {
  if (typeof localStorage === "undefined") return;
  try {
    localStorage.setItem(key, value);
  } catch {
    /* private mode / quota — ignore */
  }
}

export function createLogger<T extends Record<string, object>>(
  init: CreateLoggerOptions<T>,
): Logger<T> {
  const { stores: initialStores, localStorageKey = DEFAULT_LS_PREFIX, ...optionPatch } = init;

  const stores: Record<string, object> = { ...(initialStores as Record<string, object>) };
  let options: ResolvedLoggerOptions = mergeOptions(buildDefaultOptions(), optionPatch);
  const unsubscribes = new Map<string, () => void>();

  const lsAllKey = `${localStorageKey}:all`;
  const lsKey = (name: string) => `${localStorageKey}:${name}`;

  function isEnabledFor(name: string): boolean {
    const all = readLocalStorageValue(lsAllKey);
    if (all === "off") return false;
    if (all === "on") return true;
    return readLocalStorageValue(lsKey(name)) === "on";
  }

  function enable(name: string) {
    if (unsubscribes.has(name)) return;
    const proxy = stores[name];
    if (!proxy) return;
    let prev = snapshot(proxy);
    const unsub = subscribe(proxy, (ops) => {
      const next = snapshot(proxy);
      emitLog(name, formatOps(ops as ValtioOp[]), prev, next, options);
      prev = next;
    });
    unsubscribes.set(name, unsub);
  }

  function disable(name: string) {
    const unsub = unsubscribes.get(name);
    if (!unsub) return;
    unsub();
    unsubscribes.delete(name);
  }

  function enableAll() {
    for (const name of Object.keys(stores)) enable(name);
  }

  function disableAll() {
    for (const name of [...unsubscribes.keys()]) disable(name);
  }

  function set(target: string | "all", enabled: boolean) {
    const key = target === "all" ? lsAllKey : lsKey(target);
    writeLocalStorageValue(key, enabled ? "on" : "off");
    if (target === "all") {
      if (enabled) enableAll();
      else disableAll();
      return;
    }
    if (enabled) enable(target);
    else disable(target);
  }

  function status(): LoggerStatus {
    const perStore = {} as Record<string, string>;
    for (const name of Object.keys(stores)) {
      perStore[name] = readLocalStorageValue(lsKey(name)) ?? "(unset)";
    }
    return {
      all: readLocalStorageValue(lsAllKey) ?? "(unset)",
      perStore,
      active: [...unsubscribes.keys()],
    };
  }

  function init_(): void {
    for (const name of Object.keys(stores)) {
      if (isEnabledFor(name)) enable(name);
    }
  }

  function configure(patch: LoggerOptions): void {
    options = mergeOptions(options, patch);
  }

  function reset(): void {
    options = buildDefaultOptions();
  }

  function register(name: string, proxy: object): void {
    stores[name] = proxy;
    if (isEnabledFor(name)) enable(name);
  }

  function expose(key: string, target: object = globalThis): void {
    const api: FlowLoggerApi = {
      on: (name) => set(name ?? "all", true),
      off: (name) => set(name ?? "all", false),
      status,
      configure,
      reset,
      stores: Object.keys(stores),
    };
    (target as Record<string, unknown>)[key] = api;
  }

  return {
    init: init_,
    enable: enable as Logger<T>["enable"],
    disable: disable as Logger<T>["disable"],
    enableAll,
    disableAll,
    set: set as Logger<T>["set"],
    isEnabled: ((name: string) => isEnabledFor(name)) as Logger<T>["isEnabled"],
    active: (() => [...unsubscribes.keys()]) as Logger<T>["active"],
    status: status as Logger<T>["status"],
    configure,
    reset,
    getOptions: () => options,
    register: register as Logger<T>["register"],
    expose,
    stores: stores as T,
  };
}
