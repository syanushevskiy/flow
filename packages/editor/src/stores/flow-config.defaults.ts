import type { FlowConfig } from "com.db.tws.xsight.flow.api";
import { WAVE_SIZE } from "com.db.tws.xsight.flow.core";

/**
 * The fields of {@link FlowConfig} that the editor falls back to when a
 * loaded `FlowDocument` omits them. All of them are required at the editor
 * runtime so we can resolve every preference deterministically.
 */
export type FlowConfigDefaults = Required<
  Pick<
    FlowConfig,
    "direction" | "edgeRouting" | "ringType" | "darkMode" | "cometAnimation" | "waveSize"
  >
>;

/**
 * Built-in defaults — applied when a loaded {@link FlowDocument} omits a
 * config field. Host apps embedding the editor can override these at
 * mount time via `EditorProvider`'s `defaults` prop (which calls
 * {@link setFlowConfigDefaults} internally). See `doc/architecture.md`
 * for the precedence rules.
 */
export const DEFAULT_FLOW_CONFIG: FlowConfigDefaults = Object.freeze({
  direction: "horizontal",
  edgeRouting: "SPLINES",
  ringType: "inset",
  darkMode: false,
  cometAnimation: true,
  waveSize: WAVE_SIZE.default,
}) as FlowConfigDefaults;

let activeDefaults: FlowConfigDefaults = DEFAULT_FLOW_CONFIG;

/**
 * The defaults `syncFromIframe` actually uses for fallback. Starts as
 * {@link DEFAULT_FLOW_CONFIG} and shifts when `EditorProvider` is mounted
 * with a `defaults` override.
 */
export const getActiveFlowConfigDefaults = (): FlowConfigDefaults => activeDefaults;

/**
 * Merge an override into the active defaults. Missing fields fall back
 * to {@link DEFAULT_FLOW_CONFIG}. Called by `EditorProvider` on mount.
 */
export const setFlowConfigDefaults = (overrides: Partial<FlowConfigDefaults>): void => {
  activeDefaults = { ...DEFAULT_FLOW_CONFIG, ...overrides };
};

/** Reset to {@link DEFAULT_FLOW_CONFIG} — test teardown. */
export const resetFlowConfigDefaults = (): void => {
  activeDefaults = DEFAULT_FLOW_CONFIG;
};
