import type { HierarchyNode, DerivedFlowState } from "com.db.tws.xsight.flow.api";
import { flattenHierarchy } from "./flatten-hierarchy";
import { deriveEdges } from "./derive-edges";
import { computeAutoFitViewport } from "./compute-viewport";

export function deriveFlowState(hierarchy: HierarchyNode[]): DerivedFlowState {
  const nodes = flattenHierarchy(hierarchy);
  const edges = deriveEdges(hierarchy);
  const viewport = computeAutoFitViewport(nodes);
  return { nodes, edges, viewport };
}
