import { proxy } from "valtio";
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

export function pushHistory(entry: HistoryEntry) {
  historyState.past.push(entry);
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
