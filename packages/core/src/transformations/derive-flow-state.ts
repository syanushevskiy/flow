import type { HierarchyNode, DerivedFlowState } from "com.db.tws.xsight.flow.api";
import { flattenHierarchy } from "./flatten-hierarchy";
import { computeAutoFitViewport } from "./compute-viewport";

/**
 * Derives renderable flow state from a hierarchy node list: positioned +
 * enriched nodes and an auto-fit viewport. Edges are **not** derived — a
 * hierarchy `FlowData` declares them explicitly on its `edges` array (the
 * caller merges those in). Returns an empty `edges` array so the result
 * stays a complete {@link DerivedFlowState}.
 */
export function deriveFlowState(hierarchy: HierarchyNode[]): DerivedFlowState {
  const nodes = flattenHierarchy(hierarchy);
  const viewport = computeAutoFitViewport(nodes);
  return { nodes, edges: [], viewport };
}
