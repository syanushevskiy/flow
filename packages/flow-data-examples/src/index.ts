export type { FlowDataExample } from "./types";

export { orgChart } from "./examples/org-chart";
export { workflowWithEdges } from "./examples/workflow-with-edges";
export { fullRestore } from "./examples/full-restore";
export { minimalSingleNode } from "./examples/minimal-single-node";
export { runningWorkflow } from "./examples/running-workflow";
export { complexWorkflow } from "./examples/complex-workflow";
export { progressWaveWorkflow } from "./examples/progress-wave-workflow";
export { submitWorkflow } from "./examples/submit-workflow";
export { actionsExample } from "./examples/actions-example";

import type { FlowDataExample } from "./types";
import { orgChart } from "./examples/org-chart";
import { workflowWithEdges } from "./examples/workflow-with-edges";
import { fullRestore } from "./examples/full-restore";
import { minimalSingleNode } from "./examples/minimal-single-node";
import { runningWorkflow } from "./examples/running-workflow";
import { complexWorkflow } from "./examples/complex-workflow";
import { progressWaveWorkflow } from "./examples/progress-wave-workflow";
import { submitWorkflow } from "./examples/submit-workflow";
import { actionsExample } from "./examples/actions-example";

export const allExamples: FlowDataExample[] = [
  orgChart,
  workflowWithEdges,
  fullRestore,
  minimalSingleNode,
  runningWorkflow,
  complexWorkflow,
  progressWaveWorkflow,
  submitWorkflow,
  actionsExample,
];
