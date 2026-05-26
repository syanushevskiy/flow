import type { FlowDataExample } from "../types";

/**
 * Demonstrates the progress wave animation with parallel branches:
 * 1. A solid ring around every completed (success) node — edges flow
 *    into the ring.
 * 2. A running ring wave around the currently active node.
 * 3. A coordinated "comet" that travels from the start node, through
 *    every completed edge AND node ring, and ends at the running node
 *    — then repeats.
 *
 * After validation the flow splits into two parallel branches:
 *   Branch A (top):    Transform Data → Enrich Payload
 *   Branch B (bottom): Check Permissions → Audit Log
 * Both branches merge into the running "Sending Email" node. Only one
 * comet animates (the one whose path the derivation traces first); the
 * other branch is rendered as a static path.
 *
 * Wave timing (ringWaveOffset / waveOffset etc.) is **not** authored —
 * `deriveProgressWave` in `core` traces back from `sending` and
 * assigns slots automatically.
 */

const COL = 350;
const ROW_OFFSET = 200;

export const progressWaveWorkflow: FlowDataExample = {
  name: "Progress Wave",
  description:
    "Two parallel branches merging into a running node. The editor derives the comet path from the running anchor; upstream nodes light up as completed.",
  data: {
    kind: "layout",
    nodes: [
      {
        id: "start",
        type: "initiation",
        title: "Trigger",
        position: { x: 0, y: ROW_OFFSET },
        data: { trigger: "webhook" },
      },
      {
        id: "validate",
        type: "success",
        title: "Validate Input",
        position: { x: COL, y: ROW_OFFSET },
        data: { action: "validate" },
      },
      {
        id: "transform",
        type: "regular",
        title: "exp",
        position: { x: COL * 2, y: 0 },
        data: { action: "transform" },
      },
      {
        id: "permissions",
        type: "success",
        title: "Check Permissions",
        position: { x: COL * 2, y: ROW_OFFSET * 2 },
        data: { action: "permissions" },
      },
      {
        id: "enrich",
        type: "regular",
        title: "Enrich Payload",
        position: { x: COL * 3, y: 0 },
        data: { action: "enrich" },
      },
      {
        id: "audit",
        type: "success",
        title: "Audit Log",
        position: { x: COL * 3, y: ROW_OFFSET * 2 },
        data: { action: "audit" },
      },
      {
        id: "sending",
        type: "running",
        title: "Sending Email",
        status: "running",
        position: { x: COL * 4, y: ROW_OFFSET },
        data: { action: "email_send" },
      },
      {
        id: "notify",
        type: "regular",
        title: "Send Notification",
        position: { x: COL * 5, y: ROW_OFFSET },
        data: { action: "notify" },
      },
      {
        id: "done",
        type: "ending",
        title: "Complete",
        status: "done",
        position: { x: COL * 6, y: ROW_OFFSET },
        data: {},
      },
    ],
    edges: [
      { id: "e1", source: "start", target: "validate", type: "success" },
      // Branch A
      { id: "e2a", source: "validate", target: "transform", type: "animated" },
      { id: "e3a", source: "transform", target: "enrich", type: "animated" },
      { id: "e4a", source: "enrich", target: "sending", type: "animated" },
      // Branch B
      { id: "e2b", source: "validate", target: "permissions", type: "success" },
      { id: "e3b", source: "permissions", target: "audit", type: "success" },
      { id: "e4b", source: "audit", target: "sending", type: "running" },
      // After running node
      { id: "e5", source: "sending", target: "notify", type: "animated" },
      { id: "e6", source: "notify", target: "done", type: "animated" },
    ],
  },
};
