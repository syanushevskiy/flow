import type { HierarchyNode } from "com.db.tws.xsight.flow.api";
import type { FlowDataExample } from "../types";
import { orgChart } from "./org-chart";

const COPIES = 100;

/**
 * Recursively clone a hierarchy node, suffixing every id (root and
 * descendants) so two copies of the same tree don't collide. Pure
 * data — no React Flow concerns leak in.
 */
function cloneHierarchy(node: HierarchyNode, suffix: string): HierarchyNode {
  const next = structuredClone(node);
  next.id = `${node.id}-${suffix}`;
  if (next.children) next.children = next.children.map((c) => cloneHierarchy(c, suffix));
  return next;
}

const baseRoots: HierarchyNode[] = orgChart.data.kind === "hierarchy" ? orgChart.data.nodes : [];

/**
 * One synthetic root parents all `COPIES` cloned org-chart trees so
 * the canvas renders a single connected hierarchy (lots of layers,
 * lots of fan-out) — the worst case for tree-style layout.
 */
const megaRoot: HierarchyNode = {
  id: "mega-root",
  type: "initiation",
  title: "Mega Conglomerate",
  data: { role: "synthetic-root" },
  children: Array.from({ length: COPIES }, (_, i) => {
    const suffix = String(i).padStart(3, "0");
    return {
      id: `division-${suffix}`,
      type: "regular",
      title: `Division ${i + 1}`,
      data: { role: "division" },
      children: baseRoots.map((n) => cloneHierarchy(n, suffix)),
    } satisfies HierarchyNode;
  }),
};

// Cheap structural count for the description — sums every node in the
// composed hierarchy. Avoids a second tree walk at use time.
function count(node: HierarchyNode): number {
  return 1 + (node.children?.reduce((sum, c) => sum + count(c), 0) ?? 0);
}
const totalNodes = count(megaRoot);

export const stressTestOrgChart: FlowDataExample = {
  name: `Stress Test ${COPIES * 5} nodes (${COPIES}× Org Chart.)`,
  description: `Org Chart replicated ${COPIES} times under a synthetic root (${totalNodes} nodes total). Pure hierarchy — edges and positions are all derived. Compare side-by-side with the Complex Workflow stress test to see how tree-heavy vs DAG-heavy flows behave under the same node count.`,
  config: orgChart.config,
  data: {
    kind: "hierarchy",
    nodes: [megaRoot],
  },
};
