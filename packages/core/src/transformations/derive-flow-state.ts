import type { FlowNode, DerivedFlowState } from "com.db.tws.xsight.flow.api";
import { flattenHierarchy } from "./flatten-hierarchy";
import { computeAutoFitViewport } from "./compute-viewport";

/**
 * Derives renderable flow state from a flat flow-node list: positioned +
 * enriched nodes and an auto-fit viewport. Edges are **not** derived — a
 * `FlowData` declares them explicitly on its `edges` array (the caller
 * merges those in). Returns an empty `edges` array so the result stays a
 * complete {@link DerivedFlowState}.
 */
export function deriveFlowState(nodes: FlowNode[]): DerivedFlowState {
  const positioned = flattenHierarchy(nodes);
  const viewport = computeAutoFitViewport(positioned);
  return { nodes: positioned, edges: [], viewport };
}
