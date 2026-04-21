import type { FlowMessage } from "com.db.tws.xsight.flow.api";
import { setFlowData } from "../flow.store";
import { setMode, setToolbarConfig } from "../tool.store";
import { setDarkMode, setRingType } from "../ui-prefs.store";

export function syncFromIframe(message: FlowMessage) {
  const { data } = message.payload;
  setFlowData(data);

  setMode(data.mode ?? "read");

  const config = message.payload.config;
  if (config?.toolbar) {
    setToolbarConfig(config.toolbar);
  }
  setDarkMode(config?.darkMode ?? false);
  setRingType(config?.ringType ?? null);
}
