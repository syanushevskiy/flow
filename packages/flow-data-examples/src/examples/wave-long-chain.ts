import type { FlowDataExample } from "../types";

/**
 * A run that has got a long way: many completed steps in a row, then the
 * one that is running. The trip to the running node is far longer than
 * the progress wave is allowed to take, so the wavefront speeds up to
 * cover it in time — and the ring of the running node must nevertheless
 * keep lapping at its own calm pace, not spin at the wavefront's.
 */
const COMPLETED_STEPS = 20;

const steps = Array.from({ length: COMPLETED_STEPS }, (_, index) => ({
  id: `step-${index + 1}`,
  type: "success",
  title: `Step ${index + 1}`,
}));

/** Every node in the order the run visits it. */
const chain = [
  { id: "begin", type: "initiation", title: "Begin" },
  ...steps,
  { id: "deliver", type: "running", title: "Deliver", status: "running" },
];

export const waveLongChain: FlowDataExample = {
  name: "Wave Long Chain",
  description:
    `${COMPLETED_STEPS} completed steps leading to one that is running. The wave covers the ` +
    "long way quickly, while the running ring keeps circling at its usual calm pace.",
  data: {
    nodes: chain,
    edges: chain.slice(1).map((node, index) => ({
      id: `${chain[index].id}->${node.id}`,
      source: chain[index].id,
      target: node.id,
      type: "success",
    })),
  },
};
