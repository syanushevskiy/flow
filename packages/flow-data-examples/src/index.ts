export type { FlowDataExample } from "./types";

import { orgChart } from "./examples/org-chart";
import { workflowWithEdges } from "./examples/workflow-with-edges";
import { fullRestore } from "./examples/full-restore";
import { minimalSingleNode } from "./examples/minimal-single-node";
import { runningWorkflow } from "./examples/running-workflow";
import { complexWorkflow } from "./examples/complex-workflow";
import { progressWaveWorkflow } from "./examples/progress-wave-workflow";
import { submitWorkflow } from "./examples/submit-workflow";
import { actionsExample } from "./examples/actions-example";
import { insetRingWorkflow } from "./examples/inset-ring-workflow";

export {
  orgChart,
  workflowWithEdges,
  fullRestore,
  minimalSingleNode,
  runningWorkflow,
  complexWorkflow,
  progressWaveWorkflow,
  insetRingWorkflow,
  submitWorkflow,
  actionsExample,
};

export const allExamples = [
  orgChart,
  workflowWithEdges,
  fullRestore,
  minimalSingleNode,
  runningWorkflow,
  complexWorkflow,
  progressWaveWorkflow,
  insetRingWorkflow,
  submitWorkflow,
  actionsExample,
];
