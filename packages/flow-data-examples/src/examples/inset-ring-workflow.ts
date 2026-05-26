import type { FlowDataExample } from "../types";

/**
 * Mirror of the Progress Wave workflow but using inset ring variants.
 * Same node structure, same parallel branches — only the ring variant
 * differs so the two can be compared side by side. Wave timing is
 * derived (`deriveProgressWave` in `core`) from the `sending` running
 * anchor; the example doesn't author it.
 *
 * After validation the flow splits into two parallel branches:
 *   Branch A (top):    Transform Data → Enrich Payload
 *   Branch B (bottom): Check Permissions → Audit Log
 * Both branches merge into the running "Sending Email" node.
 */

const COL = 350;
const ROW_OFFSET = 200;

export const insetRingWorkflow: FlowDataExample = {
  name: "Inset Ring Workflow",
  description:
    "Same flow shape as Progress Wave but rendered with `*-inset` ring variants — rings hug the node border with no gap or overflow.",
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
        type: "success-inset",
        title: "Validate Input",
        position: { x: COL, y: ROW_OFFSET },
        data: { action: "validate" },
      },
      {
        id: "transform",
        type: "regular",
        title: "Transform Data",
        position: { x: COL * 2, y: 0 },
        data: { action: "transform" },
      },
      {
        id: "permissions",
        type: "success-inset",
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
        type: "success-inset",
        title: "Audit Log",
        position: { x: COL * 3, y: ROW_OFFSET * 2 },
        data: { action: "audit" },
      },
      {
        id: "sending",
        type: "running-inset",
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
      { id: "e2a", source: "validate", target: "transform", type: "animated" },
      { id: "e3a", source: "transform", target: "enrich", type: "animated" },
      { id: "e4a", source: "enrich", target: "sending", type: "animated" },
      { id: "e2b", source: "validate", target: "permissions", type: "success" },
      { id: "e3b", source: "permissions", target: "audit", type: "success" },
      { id: "e4b", source: "audit", target: "sending", type: "running" },
      { id: "e5", source: "sending", target: "notify", type: "animated" },
      { id: "e6", source: "notify", target: "done", type: "animated" },
    ],
  },
};
