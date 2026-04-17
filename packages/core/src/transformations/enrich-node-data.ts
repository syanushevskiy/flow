import type { FlowNodeAction } from "../types/flow.types";

/**
 * Merges a node's top-level `actions` into its `data` bag so that React Flow
 * node components (which only receive `data`) can access them.
 */
export function enrichNodeData(
  data: Record<string, unknown>,
  actions?: FlowNodeAction[],
): Record<string, unknown> {
  if (!actions) return data;
  return { ...data, actions };
}
