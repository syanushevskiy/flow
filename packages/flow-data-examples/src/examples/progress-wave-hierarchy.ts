import type { FlowDataExample } from "../types";

/**
 * Hierarchy variant of {@link progressWaveWorkflow}.
 *
 * A `hierarchy`-kind flow with explicit `edges`. Both branches converge on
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
    kind: "hierarchy",
    nodes: [
      { id: "start", type: "initiation", title: "Trigger", data: { trigger: "webhook" } },
      { id: "validate", type: "success", title: "Validate Input", data: { action: "validate" } },
      { id: "transform", type: "regular", title: "Transform Data", data: { action: "transform" } },
      { id: "enrich", type: "regular", title: "Enrich Payload", data: { action: "enrich" } },
      {
        id: "sending",
        type: "running",
        title: "Sending Email",
        status: "running",
        data: { action: "email_send" },
      },
      { id: "notify", type: "regular", title: "Send Notification", data: { action: "notify" } },
      { id: "done", type: "ending", title: "Complete", status: "done", data: {} },
      {
        id: "permissions",
        type: "success",
        title: "Check Permissions",
        data: { action: "permissions" },
      },
      { id: "audit", type: "success", title: "Audit Log", data: { action: "audit" } },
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
