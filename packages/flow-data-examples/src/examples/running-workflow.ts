import type { FlowDataExample } from "../types";

export const runningWorkflow: FlowDataExample = {
  name: "Running Workflow",
  description:
    "4-node workflow demonstrating running state. Shows success (completed), running (active), and animated (pending) edge types.",
  data: {
    kind: "hierarchy",
    nodes: [
      {
        id: "start",
        type: "initiation",
        title: "Trigger",
        data: { trigger: "webhook" },
      },
      {
        id: "process",
        type: "regular",
        title: "Process Data",
        data: { action: "transform" },
      },
      {
        id: "running",
        type: "running",
        title: "Sending Email",
        // `status` seeds `deriveProgressWave` — the comet traces back
        // from here through `process` to `start`.
        status: "running",
        data: { action: "email_send" },
      },
      {
        id: "done",
        type: "ending",
        title: "Complete",
        status: "done",
        data: {},
      },
    ],
    edges: [
      { id: "e1", source: "start", target: "process", type: "success" },
      { id: "e2", source: "process", target: "running", type: "running" },
      { id: "e3", source: "running", target: "done", type: "animated" },
      { id: "e1.2", source: "process", target: "done", type: "running" },
    ],
  },
};
