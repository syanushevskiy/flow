import { useSnapshot } from "valtio";
import { historyState, undo, redo } from "../stores/history.store";

export interface UseHistoryReturn {
  canUndo: boolean;
  canRedo: boolean;
  undo: () => void;
  redo: () => void;
}

export function useHistory(): UseHistoryReturn {
  const snap = useSnapshot(historyState);

  return {
    canUndo: snap.past.length > 0,
    canRedo: snap.future.length > 0,
    undo,
    redo,
  };
}
