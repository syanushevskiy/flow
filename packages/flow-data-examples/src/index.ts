import type { FlowDataExample } from "./types";
export type { FlowDataExample };

import { multiContextFanOut } from "./examples/multi-context-fan-out";
import { orgChart } from "./examples/org-chart";
import { workflowWithEdges } from "./examples/workflow-with-edges";
import { minimalSingleNode } from "./examples/minimal-single-node";
import { runningWorkflow } from "./examples/running-workflow";
import { complexWorkflow } from "./examples/complex-workflow";
import { reflector } from "./examples/reflector";
import { complexSubflow } from "./examples/complex-subflow";
import { stressTest } from "./examples/stress-test";
import { stressTestOrgChart } from "./examples/stress-test-org-chart";
import { progressWaveHierarchy } from "./examples/progress-wave-hierarchy";
import { submitWorkflow } from "./examples/submit-workflow";
import { actionsExample } from "./examples/actions-example";
import { darkModeWaveWorkflow } from "./examples/dark-mode-wave-workflow";
import { wideAppendixVertical } from "./examples/wide-appendix-vertical";
import { tallAppendixVertical } from "./examples/tall-appendix-vertical";
import { waveFork } from "./examples/wave-fork";
import { waveRunningChain } from "./examples/wave-running-chain";
import { waveCrowd } from "./examples/wave-crowd";
import { waveConfig } from "./examples/wave-config";
import { waveLongChain } from "./examples/wave-long-chain";

export {
  multiContextFanOut,
  orgChart,
  workflowWithEdges,
  minimalSingleNode,
  runningWorkflow,
  complexWorkflow,
  reflector,
  complexSubflow,
  stressTest,
  stressTestOrgChart,
  progressWaveHierarchy,
  darkModeWaveWorkflow,
  submitWorkflow,
  actionsExample,
  wideAppendixVertical,
  tallAppendixVertical,
  waveFork,
  waveRunningChain,
  waveCrowd,
  waveConfig,
  waveLongChain,
};

export const allExamples = [
  complexWorkflow,
  multiContextFanOut,
  reflector,
  orgChart,
  workflowWithEdges,
  minimalSingleNode,
  runningWorkflow,
  progressWaveHierarchy,
  darkModeWaveWorkflow,
  waveFork,
  waveRunningChain,
  waveCrowd,
  waveConfig,
  waveLongChain,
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
