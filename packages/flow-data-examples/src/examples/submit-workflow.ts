import type { FlowDataExample } from "../types";

/**
 * Showcases `mode: "submit"` — every node renders Submit / Monitor action
 * buttons instead of the default Display (read) or Settings / Link stage
 * (edit) pair. Intended for execution-time use cases where a flow is
 * triggered and monitored but not authored.
 */
export const submitWorkflow: FlowDataExample = {
  name: "Submit Workflow",
  description:
    "3-stage pipeline shown in submit mode. Each node exposes Submit and Monitor buttons for execution-time control.",
  data: {
    kind: "hierarchy",
    mode: "submit",
    nodes: [
      {
        id: "ingest",
        type: "initiation",
        title: "Ingest Data",
        data: { source: "s3://bucket/inputs" },
      },
      {
        id: "transform",
        type: "regular",
        title: "Transform",
        data: { pipeline: "normalize-v2" },
      },
      {
        id: "publish",
        type: "ending",
        title: "Publish Results",
        data: { target: "warehouse" },
      },
    ],
    edges: [
      { id: "e1", source: "ingest", target: "transform", type: "success" },
      { id: "e2", source: "transform", target: "publish", type: "success" },
    ],
  },
};
