import type { FlowDataMessage } from "com.db.tws.xsight.flow.api";
import { sanitizeExecutionState, sanitizeFlowData } from "com.db.tws.xsight.flow.core";
import { NODE_TYPE_NAMES } from "com.db.tws.xsight.flow.components";
import { setFlowData, setFlowParent } from "../flow.store";
import { applyExecutionState, clearExecution, setExecutionDocRevision } from "../execution.store";
import { setMode, setToolbarConfig } from "../tool.store";
import { setCometAnimation, setDarkMode, setRingType, setWaveSize } from "../ui-prefs.store";
import { setDirection, setEdgeRouting } from "../layout.store";
import { setLayoutReady } from "../render-gate.store";
import { getActiveFlowConfigDefaults } from "../flow-config.defaults";
import { flowEvents } from "../flow-events";

/**
 * Applies a freshly-received `FLOW_DATA` payload to every relevant store.
 *
 * **Priority for editor preferences** (direction, edgeRouting, ringType,
 * darkMode, cometAnimation, waveSize): if `config.field` is present, that value wins; otherwise
 * the field falls back to the *active* flow-config defaults
 * (built-in `DEFAULT_FLOW_CONFIG` unless the host overrode them via
 * `EditorProvider`'s `defaults` prop on mount). This way a loaded flow
 * always lands in a deterministic state — either declared by the host,
 * or the host's documented default, or the editor's built-in default —
 * regardless of what the user had set in a previous session.
 */
/**
 * Fingerprint of the last applied document, MINUS its `execution`
 * passenger. When two consecutive FLOW_DATA pushes differ only in
 * `execution`, the host is ticking through the document channel — full
 * re-layout and canvas blink per tick, exactly what EXECUTION_STATE
 * exists to avoid. We warn instead of optimising it away: the re-layout
 * is the contract of FLOW_DATA; the fix belongs host-side.
 */
let lastDocumentFingerprint: string | null = null;

/** Test hook: clears cross-load module state. */
export function resetSyncFromIframe(): void {
  lastDocumentFingerprint = null;
}

export function syncFromIframe(message: FlowDataMessage) {
  const { execution, ...document } = message.payload;
  const documentFingerprint = JSON.stringify(document);
  if (
    execution !== undefined &&
    lastDocumentFingerprint !== null &&
    documentFingerprint === lastDocumentFingerprint
  ) {
    console.warn(
      "[Flow] FLOW_DATA re-push identical to the loaded document except `execution`. " +
        "Send EXECUTION_STATE for ticks — document pushes re-run layout and blink the canvas.",
    );
  }
  lastDocumentFingerprint = documentFingerprint;

  // Clean the incoming payload: empty/unknown node types → "regular", and
  // drop edges missing a source/target (with a console summary). Dangling
  // edges (referencing a missing node) are pruned later by `setFlowData`.
  const data = sanitizeFlowData(message.payload.data, NODE_TYPE_NAMES);
  // Withhold the new document's nodes from React Flow until its first ELK
  // pass commits positions, so each node mounts once at its final geometry
  // (no pre-layout flash → jump). Reopened in `useLayoutEngine.runLayout`.
  setLayoutReady(false);
  setFlowData(data);

  // Execution overlay: a new document NEVER inherits the previous overlay
  // (nodeIds collide across documents — subflow navigation would paint the
  // wrong graph). The `execution` passenger, when present, is applied
  // atomically with its own document and therefore skips the revision gate.
  setExecutionDocRevision(message.payload.revision ?? null);
  clearExecution();
  if (execution !== undefined) {
    applyExecutionState(
      sanitizeExecutionState(
        execution,
        data.nodes.map((node) => node.id),
        data.edges.map((edge) => edge.id),
      ),
      { fromPassenger: true },
    );
  }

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
  setWaveSize(config?.waveSize ?? defaults.waveSize);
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
