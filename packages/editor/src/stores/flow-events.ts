/**
 * Lightweight intra-editor event bus — distinct from the host-facing
 * `FlowEvent` channel (`api/events.ts`). Used to signal moments that
 * matter to multiple internal subscribers but aren't React state in any
 * one store.
 *
 * Today there's exactly one event: `"document-loaded"`, emitted by
 * `syncFromIframe` after a fresh `FlowDocument` has been applied to
 * every store. The layout hook subscribes to re-run ELK and refit the
 * viewport so a subflow / back / re-send always lands fully visible.
 *
 * Implementation is a thin wrapper over `EventTarget` — zero deps,
 * runs in the browser, easy to mock in tests.
 */
type EditorEventName = "document-loaded";

const target: EventTarget = new EventTarget();

export const flowEvents = {
  emit(name: EditorEventName): void {
    target.dispatchEvent(new Event(name));
  },
  /** Subscribe to an event; returns an unsubscribe function. */
  on(name: EditorEventName, listener: () => void): () => void {
    target.addEventListener(name, listener);
    return () => target.removeEventListener(name, listener);
  },
};
