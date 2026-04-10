import type { FlowMessage } from "com.db.tws.xsight.flow.api";
import { setFlowData } from "../flow.store";
import { editorState } from "../editor.store";

export function syncFromIframe(message: FlowMessage) {
  setFlowData(message.payload.data);

  if (message.payload.config) {
    const config = message.payload.config;
    if (config.toolbar) {
      editorState.toolbarConfig = config.toolbar;
    }
  }
}
