import type { FlowDataExample } from "./types";
export type { FlowDataExample };

import { orgChart } from "./examples/org-chart";
import { workflowWithEdges } from "./examples/workflow-with-edges";
import { fullRestore } from "./examples/full-restore";
import { minimalSingleNode } from "./examples/minimal-single-node";
import { runningWorkflow } from "./examples/running-workflow";
import { complexWorkflow } from "./examples/complex-workflow";
import { reflector } from "./examples/reflector";
import { complexSubflow } from "./examples/complex-subflow";
import { stressTest } from "./examples/stress-test";
import { stressTestOrgChart } from "./examples/stress-test-org-chart";
import { progressWaveWorkflow } from "./examples/progress-wave-workflow";
import { progressWaveHierarchy } from "./examples/progress-wave-hierarchy";
import { submitWorkflow } from "./examples/submit-workflow";
import { actionsExample } from "./examples/actions-example";
import { insetRingWorkflow } from "./examples/inset-ring-workflow";
import { darkModeWaveWorkflow } from "./examples/dark-mode-wave-workflow";
import { wideAppendixVertical } from "./examples/wide-appendix-vertical";
import { tallAppendixVertical } from "./examples/tall-appendix-vertical";

export {
  orgChart,
  workflowWithEdges,
  fullRestore,
  minimalSingleNode,
  runningWorkflow,
  complexWorkflow,
  reflector,
  complexSubflow,
  stressTest,
  stressTestOrgChart,
  progressWaveWorkflow,
  progressWaveHierarchy,
  insetRingWorkflow,
  darkModeWaveWorkflow,
  submitWorkflow,
  actionsExample,
  wideAppendixVertical,
  tallAppendixVertical,
};

export const allExamples = [
  complexWorkflow,
  reflector,
  orgChart,
  workflowWithEdges,
  fullRestore,
  minimalSingleNode,
  runningWorkflow,
  progressWaveWorkflow,
  progressWaveHierarchy,
  insetRingWorkflow,
  darkModeWaveWorkflow,
  submitWorkflow,
  actionsExample,
  wideAppendixVertical,
  tallAppendixVertical,
  stressTest,
  stressTestOrgChart,
];

/**
 * Examples keyed by a slug derived from `name` (lowercase, hyphenated).
 * Used by the playground to resolve `NODE_OPEN_CLICK.subflowId` → example
 * and `FLOW_BACK.flowId` → example without a separate id field.
 */
export const examplesById: Record<string, FlowDataExample> = Object.fromEntries(
  [...allExamples, complexSubflow].map((ex) => [exampleSlug(ex.name), ex]),
);

/** Slugifies an example's name into a host-recognised flow id. */
export function exampleSlug(name: string): string {
  return name.toLowerCase().replace(/\s+/g, "-");
}
