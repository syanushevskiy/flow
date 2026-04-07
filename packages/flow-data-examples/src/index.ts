export type { FlowDataExample } from "./types";

export { orgChart } from "./examples/org-chart";
export { workflowWithEdges } from "./examples/workflow-with-edges";
export { fullRestore } from "./examples/full-restore";
export { minimalSingleNode } from "./examples/minimal-single-node";
export { runningWorkflow } from "./examples/running-workflow";

import type { FlowDataExample } from "./types";
import { orgChart } from "./examples/org-chart";
import { workflowWithEdges } from "./examples/workflow-with-edges";
import { fullRestore } from "./examples/full-restore";
import { minimalSingleNode } from "./examples/minimal-single-node";
import { runningWorkflow } from "./examples/running-workflow";

export const allExamples: FlowDataExample[] = [
  orgChart,
  workflowWithEdges,
  fullRestore,
  minimalSingleNode,
  runningWorkflow,
];
