export interface HistoryEntry {
  type: "DELETE_NODE" | "ADD_NODE" | "UPDATE_NODE" | "MOVE_NODE";
  data: Record<string, unknown>;
  timestamp: number;
}
