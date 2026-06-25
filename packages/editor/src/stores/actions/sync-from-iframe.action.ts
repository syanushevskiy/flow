import type { FlowMessage } from "com.db.tws.xsight.flow.api";
import { sanitizeFlowData } from "com.db.tws.xsight.flow.core";
import { NODE_TYPE_NAMES } from "com.db.tws.xsight.flow.components";
import { setFlowData, setFlowParent } from "../flow.store";
import { setMode, setToolbarConfig } from "../tool.store";
import { setCometAnimation, setDarkMode, setRingType } from "../ui-prefs.store";
import { setDirection, setEdgeRouting } from "../layout.store";
import { setLayoutReady } from "../render-gate.store";
import { getActiveFlowConfigDefaults } from "../flow-config.defaults";
import { flowEvents } from "../flow-events";

/**
 * Applies a freshly-received `FLOW_DATA` payload to every relevant store.
 *
 * **Priority for editor preferences** (direction, edgeRouting, ringType,
 * darkMode): if `config.field` is present, that value wins; otherwise
 * the field falls back to the *active* flow-config defaults
 * (built-in `DEFAULT_FLOW_CONFIG` unless the host overrode them via
 * `EditorProvider`'s `defaults` prop on mount). This way a loaded flow
 * always lands in a deterministic state — either declared by the host,
 * or the host's documented default, or the editor's built-in default —
 * regardless of what the user had set in a previous session.
 */
export function syncFromIframe(message: FlowMessage) {
  // Clean the incoming payload: empty/unknown node types → "regular", and
  // drop edges missing a source/target (with a console summary). Dangling
  // edges (referencing a missing node) are pruned later by `setFlowData`.
  const data = sanitizeFlowData(message.payload.data, NODE_TYPE_NAMES);
  // Withhold the new document's nodes from React Flow until its first ELK
  // pass commits positions, so each node mounts once at its final geometry
  // (no pre-layout flash → jump). Reopened in `useLayoutEngine.runLayout`.
  setLayoutReady(false);
  setFlowData(data);

  setMode(data.mode ?? "read");

  const config = message.payload.config;
  if (config?.toolbar) {
    setToolbarConfig(config.toolbar);
  }
  const defaults = getActiveFlowConfigDefaults();
  setDarkMode(config?.darkMode ?? defaults.darkMode);
  setRingType(config?.ringType ?? defaults.ringType);
  setDirection(config?.direction ?? defaults.direction);
  setEdgeRouting(config?.edgeRouting ?? defaults.edgeRouting);
  setCometAnimation(config?.cometAnimation ?? defaults.cometAnimation);
  // Document-level parent reference (set when the host re-sends a flow
  // in response to NODE_OPEN_CLICK). Cleared when absent so loading
  // the root flow clears any prior pill.
  setFlowParent(message.payload.parent ?? null);

  // Signal every internal subscriber (currently the layout hook) that
  // a fresh document has fully landed. Distinct from the host-facing
  // `FLOW_DATA_LOADED` event the receiver sends back to the parent
  // window — this one is intra-editor only.
  flowEvents.emit("document-loaded");
}
