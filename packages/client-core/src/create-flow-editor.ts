import type {
  ExecutionState,
  FlowDocument,
  FlowEvent,
  FlowEventPayloadMap,
  FlowEventType,
  FlowLoadedPayload,
  FlowMessage,
} from "com.db.tws.xsight.flow.api";
import { isFlowEventType } from "./flow-event-types";

export interface FlowEditorOptions {
  /** Element the editor's `<iframe>` is created in. The iframe fills it. */
  container: HTMLElement;
  /** URL of the editor app. */
  src: string;
  /**
   * Origins the editor may be served from. Messages are sent only to, and
   * accepted only from, these origins, and `src` must be one of them. An
   * empty list trusts nobody. `"*"` trusts every origin: local development
   * only.
   */
  allowedOrigins: string[];
  /** Accessible name of the `<iframe>`. Default `"Flow Editor"`. */
  title?: string;
}

/** Stops the handler it was returned for. */
export type Unsubscribe = () => void;

/** A running editor, returned by {@link createFlowEditor}. */
export interface FlowEditorHandle {
  /** The editor's `<iframe>`, already in the container. */
  readonly iframe: HTMLIFrameElement;
  /**
   * Resolves with the editor's version once it has loaded and listens
   * (`FLOW_LOADED`). Rejects if the editor is destroyed before that.
   */
  readonly ready: Promise<FlowLoadedPayload>;
  /**
   * Shows a flow (`FLOW_DATA`). Before the editor is ready, only the latest
   * call is kept and sent once it is.
   */
  loadFlow(document: FlowDocument): void;
  /**
   * Paints live execution state over the loaded flow (`EXECUTION_STATE`).
   * Before the editor is ready, only the latest call is kept and sent after
   * the flow.
   */
  setExecutionState(state: ExecutionState): void;
  /** Calls `handler` with the payload of every `type` event. */
  on<K extends FlowEventType>(
    type: K,
    handler: (payload: FlowEventPayloadMap[K]) => void,
  ): Unsubscribe;
  /** Calls `handler` with every event. */
  onAny(handler: (event: FlowEvent) => void): Unsubscribe;
  /** Removes the iframe and stops listening. Safe to call twice. */
  destroy(): void;
}

const ANY_ORIGIN = "*";
const DEFAULT_TITLE = "Flow Editor";

type PayloadHandler = (payload: unknown) => void;
type EventHandler = (event: FlowEvent) => void;

/**
 * The origin messages to the editor are addressed to: the origin of `src`,
 * which must be allowed — or `"*"` when every origin is.
 */
function targetOriginFor(src: string, allowedOrigins: readonly string[]): string {
  if (allowedOrigins.includes(ANY_ORIGIN)) return ANY_ORIGIN;
  const origin = new URL(src, window.location.href).origin;
  if (!allowedOrigins.includes(origin)) {
    throw new Error(
      `createFlowEditor: the editor's origin "${origin}" is not in allowedOrigins (${JSON.stringify(allowedOrigins)}).`,
    );
  }
  return origin;
}

/** The message as an editor event, or `null` when it is not one. */
function toFlowEvent(data: unknown): FlowEvent | null {
  if (typeof data !== "object" || data === null) return null;
  const { type, payload } = data as { type?: unknown; payload?: unknown };
  if (typeof type !== "string" || !isFlowEventType(type)) return null;
  if (typeof payload !== "object" || payload === null) return null;
  return data as FlowEvent;
}

/** Runs one handler; a handler that throws does not stop the others. */
function callSafely<T>(handler: (value: T) => void, value: T): void {
  try {
    handler(value);
  } catch (error) {
    console.error("createFlowEditor: an event handler threw.", error);
  }
}

function createIframe(src: string, title: string): HTMLIFrameElement {
  const iframe = document.createElement("iframe");
  iframe.src = src;
  iframe.title = title;
  iframe.style.display = "block";
  iframe.style.width = "100%";
  iframe.style.height = "100%";
  iframe.style.border = "0";
  return iframe;
}

/**
 * Embeds the Flow editor in `options.container` and returns a handle to
 * drive it: send flows and execution state, listen to its events, remove it.
 * Framework-agnostic — Angular, React or a plain page wrap the same handle.
 *
 * @throws when `container` or `src` is missing, or the origin of `src` is
 *   not in `allowedOrigins`.
 */
export function createFlowEditor(options: FlowEditorOptions): FlowEditorHandle {
  const { container, src, allowedOrigins } = options;
  if (!container) throw new Error("createFlowEditor: `container` is required.");
  if (!src) throw new Error("createFlowEditor: `src` is required.");
  const targetOrigin = targetOriginFor(src, allowedOrigins);
  const acceptsAnyOrigin = targetOrigin === ANY_ORIGIN;

  const iframe = createIframe(src, options.title ?? DEFAULT_TITLE);
  const handlers = new Map<FlowEventType, Set<PayloadHandler>>();
  const anyHandlers = new Set<EventHandler>();
  let isReady = false;
  let destroyed = false;
  // Before FLOW_LOADED only the latest of each message matters; the flow goes first.
  let pendingDocument: FlowDocument | null = null;
  let pendingState: ExecutionState | null = null;

  // Assigned by the Promise executor below, which runs synchronously.
  let resolveReady!: (payload: FlowLoadedPayload) => void;
  let rejectReady!: (reason: Error) => void;
  const ready = new Promise<FlowLoadedPayload>((resolve, reject) => {
    resolveReady = resolve;
    rejectReady = reject;
  });
  // A host that never awaits `ready` must not see an unhandled rejection on destroy.
  ready.catch(() => undefined);

  function post(message: FlowMessage): void {
    const target = iframe.contentWindow;
    if (target) target.postMessage(message, targetOrigin);
  }

  function markReady(payload: FlowLoadedPayload): void {
    if (isReady) return;
    isReady = true;
    if (pendingDocument) post({ type: "FLOW_DATA", payload: pendingDocument });
    if (pendingState) post({ type: "EXECUTION_STATE", payload: pendingState });
    pendingDocument = null;
    pendingState = null;
    resolveReady(payload);
  }

  function dispatch(event: FlowEvent): void {
    const forType = handlers.get(event.type);
    if (forType) forType.forEach((handler) => callSafely(handler, event.payload as unknown));
    anyHandlers.forEach((handler) => callSafely(handler, event));
  }

  function onMessage(message: MessageEvent): void {
    if (message.source !== iframe.contentWindow) return;
    if (!acceptsAnyOrigin && !allowedOrigins.includes(message.origin)) return;
    const event = toFlowEvent(message.data);
    if (!event) return;
    if (event.type === "FLOW_LOADED") markReady(event.payload);
    dispatch(event);
  }

  // Listen before the iframe exists, so its first FLOW_LOADED is never missed.
  window.addEventListener("message", onMessage);
  container.appendChild(iframe);

  return {
    iframe,
    ready,
    loadFlow(document) {
      if (destroyed) return;
      if (isReady) post({ type: "FLOW_DATA", payload: document });
      else pendingDocument = document;
    },
    setExecutionState(state) {
      if (destroyed) return;
      if (isReady) post({ type: "EXECUTION_STATE", payload: state });
      else pendingState = state;
    },
    on(type, handler) {
      const forType = handlers.get(type) ?? new Set<PayloadHandler>();
      handlers.set(type, forType);
      const entry = handler as PayloadHandler;
      forType.add(entry);
      return () => {
        forType.delete(entry);
      };
    },
    onAny(handler) {
      anyHandlers.add(handler);
      return () => {
        anyHandlers.delete(handler);
      };
    },
    destroy() {
      if (destroyed) return;
      destroyed = true;
      window.removeEventListener("message", onMessage);
      handlers.clear();
      anyHandlers.clear();
      pendingDocument = null;
      pendingState = null;
      if (!isReady)
        rejectReady(new Error("createFlowEditor: destroyed before the editor was ready."));
      iframe.remove();
    },
  };
}
