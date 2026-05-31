import type { HierarchyNode, FlowEdge } from "com.db.tws.xsight.flow.api";
import type { FlowDataExample } from "../types";
import { orgChart } from "./org-chart";

const COPIES = 100;

const base = orgChart.data.kind === "hierarchy" ? orgChart.data : { nodes: [], edges: [] };
const baseNodes = base.nodes;
const baseEdges = base.edges ?? [];
// Each cloned org chart connects to the synthetic root via its own root —
// the first node in the flat list.
const baseRootId = baseNodes[0]?.id ?? "";

/**
 * One synthetic root fans out to `COPIES` cloned org charts so the canvas
 * renders a single connected hierarchy (lots of layers, lots of fan-out) —
 * the worst case for tree-style layout. Built as flat nodes + explicit
 * edges (ids suffixed per copy so clones never collide).
 */
const nodes: HierarchyNode[] = [
  {
    id: "mega-root",
    type: "initiation",
    title: "Mega Conglomerate",
    data: { role: "synthetic-root" },
  },
];
const edges: FlowEdge[] = [];

for (let i = 0; i < COPIES; i++) {
  const suffix = String(i).padStart(3, "0");
  const divisionId = `division-${suffix}`;
  nodes.push({
    id: divisionId,
    type: "regular",
    title: `Division ${i + 1}`,
    data: { role: "division" },
  });
  edges.push({ id: `mega-root->${divisionId}`, source: "mega-root", target: divisionId });

  for (const n of baseNodes) {
    nodes.push({ ...structuredClone(n), id: `${n.id}-${suffix}` });
  }
  for (const e of baseEdges) {
    edges.push({
      id: `${e.id}-${suffix}`,
      source: `${e.source}-${suffix}`,
      target: `${e.target}-${suffix}`,
    });
  }
  // Stitch the division to the cloned org chart's root.
  edges.push({
    id: `${divisionId}->${baseRootId}-${suffix}`,
    source: divisionId,
    target: `${baseRootId}-${suffix}`,
  });
}

const totalNodes = nodes.length;

export const stressTestOrgChart: FlowDataExample = {
  name: `Stress Test ${totalNodes} nodes (${COPIES}× Org Chart)`,
  description: `Org Chart replicated ${COPIES} times under a synthetic root (${totalNodes} nodes total). Flat hierarchy nodes with explicit edges; positions are derived. Compare side-by-side with the Complex Workflow stress test to see how tree-heavy vs DAG-heavy flows behave under the same node count.`,
  config: orgChart.config,
  data: {
    kind: "hierarchy",
    nodes,
    edges,
  },
};
