import type { FlowDataExample } from "../types";

/**
 * More running nodes than the progress wave will animate at once (the
 * limit is 12 — `maxAnimatedPaths` in `deriveProgressWave`). Past it the
 * canvas falls back to still rings and edges: status stays readable in
 * colour, and nothing is repainted every frame.
 */
const WORKER_COUNT = 13;

const workers = Array.from({ length: WORKER_COUNT }, (_, index) => {
  const id = `worker-${index + 1}`;
  return {
    node: { id, type: "running", title: `Worker ${index + 1}`, status: "running" },
    edge: { id: `dispatch->${id}`, source: "dispatch", target: id, type: "running" },
  };
});

export const waveCrowd: FlowDataExample = {
  name: "Wave Crowd",
  description:
    `${WORKER_COUNT} nodes running at once — one more than the progress wave animates. The ` +
    "canvas shows still rings and edges instead: statuses stay readable, nothing animates.",
  data: {
    nodes: [
      { id: "dispatch", type: "initiation", title: "Dispatch" },
      ...workers.map((worker) => worker.node),
    ],
    edges: workers.map((worker) => worker.edge),
  },
};
