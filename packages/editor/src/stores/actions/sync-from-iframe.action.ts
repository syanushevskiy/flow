import type { FlowMessage } from "com.db.tws.xsight.flow.api";
import { setFlowData } from "../flow.store";
import { editorState, setMode } from "../editor.store";

export function syncFromIframe(message: FlowMessage) {
  const { data } = message.payload;
  setFlowData(data);

  // Mode is optional in FlowData; fall back to "read" when unspecified.
  setMode(data.mode ?? "read");

  // Always reset config-driven fields so switching to an example without
  // config reverts to defaults (darkMode off, ringType unset).
  const config = message.payload.config;
  if (config?.toolbar) {
    editorState.toolbarConfig = config.toolbar;
  }
  editorState.darkMode = config?.darkMode ?? false;
  editorState.ringType = config?.ringType ?? null;
}
