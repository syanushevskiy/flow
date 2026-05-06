import { proxy, ref } from "valtio";
import type { HistoryEntry } from "com.db.tws.xsight.flow.api";

export type { HistoryEntry };

export interface HistoryState {
  past: HistoryEntry[];
  future: HistoryEntry[];
}

export const historyState = proxy<HistoryState>({
  past: [],
  future: [],
});

/**
 * History entries are immutable restoration payloads — never mutated after push.
 * Wrapping `data` with valtio's `ref()` opts the (potentially large) snapshot
 * out of recursive proxying so the cost doesn't grow with stack depth.
 */
export function pushHistory(entry: HistoryEntry) {
  const wrapped: HistoryEntry = {
    ...entry,
    data: ref(entry.data),
  };
  historyState.past.push(wrapped);
  historyState.future = [];
}

export function undo() {
  const entry = historyState.past.pop();
  if (entry) {
    historyState.future.push(entry);
  }
}

export function redo() {
  const entry = historyState.future.pop();
  if (entry) {
    historyState.past.push(entry);
  }
}
