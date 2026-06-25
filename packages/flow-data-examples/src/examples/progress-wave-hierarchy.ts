import type { FlowDataExample } from "../types";

/**
 * Progress-wave flow.
 *
 * A flat flow with explicit `edges`. Both branches converge on
 * the single `sending` running node (`enrich → sending` and
 * `audit → sending`), so it has two predecessors — the DAG the old nested
 * form faked by repeating the `sending` id under two parents.
 *
 *   start → validate ┬─ transform → enrich ─┐
 *                    └─ permissions → audit ─┴→ sending → notify → done
 *
 * Wave timing is **not** authored; `deriveProgressWave` traces it from the
 * `sending` running anchor at canvas time.
 */
export const progressWaveHierarchy: FlowDataExample = {
  name: "Progress Wave (Hierarchy)",
  description:
    "Hierarchy form of the progress wave workflow. Explicit edges; both branches converge on the single running `sending` node, so positions are derived and the wave traces back from it.",
  data: {
    nodes: [
      { id: "start", type: "initiation", title: "Trigger" },
      { id: "validate", type: "success", title: "Validate Input" },
      { id: "transform", type: "regular", title: "Transform Data" },
      { id: "enrich", type: "regular", title: "Enrich Payload" },
      {
        id: "sending",
        type: "running",
        title: "Sending Email",
        status: "running",
      },
      { id: "notify", type: "regular", title: "Send Notification" },
      { id: "done", type: "ending", title: "Complete", status: "done" },
      {
        id: "permissions",
        type: "success",
        title: "Check Permissions",
      },
      { id: "audit", type: "success", title: "Audit Log" },
    ],
    edges: [
      { id: "start->validate", source: "start", target: "validate" },
      { id: "validate->transform", source: "validate", target: "transform" },
      { id: "validate->permissions", source: "validate", target: "permissions" },
      { id: "transform->enrich", source: "transform", target: "enrich" },
      { id: "enrich->sending", source: "enrich", target: "sending" },
      { id: "permissions->audit", source: "permissions", target: "audit" },
      { id: "audit->sending", source: "audit", target: "sending" },
      { id: "sending->notify", source: "sending", target: "notify" },
      { id: "notify->done", source: "notify", target: "done" },
    ],
  },
};
