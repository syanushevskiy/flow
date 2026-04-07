import type { FlowMessage } from "@flow/api";
import { setHierarchy } from "../flow.store";
import { editorState } from "../editor.store";

export function syncFromIframe(message: FlowMessage) {
  setHierarchy(message.payload.nodes);

  if (message.payload.config) {
    const config = message.payload.config;
    if (config.toolbar) {
      editorState.toolbarConfig = config.toolbar;
    }
  }
}
