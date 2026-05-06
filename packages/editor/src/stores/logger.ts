import {
  createLogger,
  type Logger,
  type LoggerOptions,
} from "com.db.tws.xsight.flow.valtio-logger";
import { flowState } from "./flow.store";
import { historyState } from "./history.store";
import { editModeState } from "./edit-mode.store";
import { selectionState } from "./selection.store";
import { toolState } from "./tool.store";
import { uiPrefsState } from "./ui-prefs.store";

/* =========================================================================
 * Thin application wrapper around the generic `valtio-logger` package.
 * Pre-wires the six editor stores and preserves the existing public API
 * (`initFlowLogger`, `window.flowLogger`) for backward compatibility.
 * ========================================================================= */

const editorStores = {
  toolState,
  selectionState,
  uiPrefsState,
  editModeState,
  flowState,
  historyState,
} as const;

export const LOGGER_STORES = Object.keys(editorStores) as (keyof typeof editorStores)[];

export type LoggerStoreName = (typeof LOGGER_STORES)[number];

type EditorLogger = Logger<typeof editorStores>;

const loggerInstance: EditorLogger = createLogger({
  stores: editorStores,
  localStorageKey: "flow-logger",
});

/** Re-export the logger instance for test / advanced use. */
export const flowLogger: EditorLogger = loggerInstance;

export function configureFlowLogger(options: LoggerOptions): void {
  loggerInstance.configure(options);
}

export function resetFlowLoggerConfig(): void {
  loggerInstance.reset();
}

export function getFlowLoggerOptions() {
  return loggerInstance.getOptions();
}

export function enableLogger(name: LoggerStoreName): void {
  loggerInstance.enable(name);
}

export function disableLogger(name: LoggerStoreName): void {
  loggerInstance.disable(name);
}

export function enableAllLoggers(): void {
  loggerInstance.enableAll();
}

export function disableAllLoggers(): void {
  loggerInstance.disableAll();
}

export function setLoggerEnabled(target: LoggerStoreName | "all", enabled: boolean): void {
  loggerInstance.set(target, enabled);
}

export function isLoggerEnabled(name: LoggerStoreName): boolean {
  return loggerInstance.isEnabled(name);
}

export function getActiveLoggers(): LoggerStoreName[] {
  return loggerInstance.active();
}

export function getLoggerStatus() {
  return loggerInstance.status();
}

/**
 * Initialises logging from localStorage settings and exposes
 * `window.flowLogger` for runtime toggling from the browser console.
 * Safe to call multiple times.
 */
export function initFlowLogger(options?: LoggerOptions): void {
  if (options) loggerInstance.configure(options);
  loggerInstance.init();
  if (typeof window !== "undefined") loggerInstance.expose("flowLogger");
}

// Re-export the generic helper so editor consumers can do their own diff rendering.
export { diffFromOps, DEFAULT_COLORS } from "com.db.tws.xsight.flow.valtio-logger";
export type {
  LoggerOptions,
  LoggerColors,
  LoggerCallbackContext,
  LogLevel,
  ConsoleLike,
  FormattedOp,
  DiffEntry,
  DiffKind,
  FlowLoggerApi,
  LoggerStatus,
} from "com.db.tws.xsight.flow.valtio-logger";
