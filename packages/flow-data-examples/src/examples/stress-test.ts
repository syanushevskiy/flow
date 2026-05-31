import type { FlowEdge, HierarchyNode } from "com.db.tws.xsight.flow.api";
import type { FlowDataExample } from "../types";
import { complexWorkflow } from "./complex-workflow";

const COPIES = 50;

/**
 * Suffix every id-bearing field on a node so two clones never collide.
 * Source/target on edges get the same treatment; everything else
 * (titles, status, data) is deep-cloned by value through
 * `structuredClone` so each copy stays independent.
 */
function cloneNode(node: HierarchyNode, suffix: string): HierarchyNode {
  const next = structuredClone(node);
  next.id = `${node.id}-${suffix}`;
  return next;
}

function cloneEdge(edge: FlowEdge, suffix: string): FlowEdge {
  const next = structuredClone(edge);
  next.id = `${edge.id}-${suffix}`;
  next.source = `${edge.source}-${suffix}`;
  next.target = `${edge.target}-${suffix}`;
  return next;
}

const baseNodes = complexWorkflow.data.kind === "hierarchy" ? complexWorkflow.data.nodes : [];
const baseEdges =
  (complexWorkflow.data.kind === "hierarchy" ? complexWorkflow.data.edges : []) ?? [];

const nodes: HierarchyNode[] = [];
const edges: FlowEdge[] = [];

for (let i = 0; i < COPIES; i++) {
  const suffix = String(i).padStart(3, "0");
  for (const n of baseNodes) nodes.push(cloneNode(n, suffix));
  for (const e of baseEdges) edges.push(cloneEdge(e, suffix));
  // Stitch copy i's terminal end into copy (i+1)'s trigger so the
  // whole thing renders as one connected mega-flow rather than 100
  // disjoint islands — gives ELK a much harder layout problem and
  // makes the result a single navigable canvas.
  if (i > 0) {
    const prevSuffix = String(i - 1).padStart(3, "0");
    edges.push({
      id: `bridge-${prevSuffix}-${suffix}`,
      source: `final-end-${prevSuffix}`,
      target: `trigger-${suffix}`,
      type: "animated",
    });
  }
}

export const stressTest: FlowDataExample = {
  name: `Stress Test ${nodes.length} nodes (${COPIES}× Complex)`,
  description: `Complex Workflow replicated ${COPIES} times and stitched end-to-trigger into one giant connected flow (${nodes.length} nodes, ${edges.length} edges). Exercises ELK layout, appendix reservation, ring/comet rendering, and React Flow virtualisation at scale — expect a multi-second initial layout. Use to spot perf regressions; not intended as a realistic example.`,
  config: complexWorkflow.config,
  data: {
    kind: "hierarchy",
    nodes,
    edges,
  },
};
