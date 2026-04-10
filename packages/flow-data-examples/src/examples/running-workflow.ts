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
        label: "Trigger",
        data: { trigger: "webhook" },
      },
      {
        id: "process",
        type: "regular",
        label: "Process Data",
        data: { action: "transform" },
      },
      {
        id: "running",
        type: "running",
        label: "Sending Email",
        data: { action: "email_send" },
      },
      {
        id: "done",
        type: "ending",
        label: "Complete",
        data: { status: "done" },
      },
    ],
    edges: [
      { id: "e1", source: "start", target: "process", type: "success" },
      { id: "e2", source: "process", target: "running", type: "running" },
      { id: "e3", source: "running", target: "done", type: "animated" },
    ],
  },
};
