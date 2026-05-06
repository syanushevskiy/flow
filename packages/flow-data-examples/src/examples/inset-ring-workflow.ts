import type { FlowDataExample } from "../types";

/**
 * Mirror of the Progress Wave workflow but using inset ring variants.
 * Same node structure, same parallel branches, same wave timing —
 * only the ring variant differs so the two can be compared side by side.
 *
 * After validation the flow splits into two parallel branches:
 *   Branch A (top):    Transform Data → Enrich Payload
 *   Branch B (bottom): Check Permissions → Audit Log
 * Both branches merge into the running "Sending Email" node.
 */

const WAVE_CYCLE = 4; // total cycle duration in seconds

// Each branch: 4 edges + 3 rings = 7 segments
const TOTAL_SEGMENTS = 7;
const SEG = 1 / TOTAL_SEGMENTS;

// Layout constants
const COL = 350; // horizontal spacing between columns
const ROW_OFFSET = 200; // vertical offset for parallel branches

export const insetRingWorkflow: FlowDataExample = {
  name: "Inset Ring Workflow",
  description:
    "Mirror of Progress Wave using inset ring variants. Same parallel branches, same wave timing — rings hug the node border with no gap or overflow.",
  data: {
    kind: "layout",
    nodes: [
      // Col 0: start
      {
        id: "start",
        type: "initiation",
        title: "Trigger",
        position: { x: 0, y: ROW_OFFSET },
        data: { trigger: "webhook" },
      },
      // Col 1: validate (shared)
      {
        id: "validate",
        type: "success-inset",
        title: "Validate Input",
        position: { x: COL, y: ROW_OFFSET },
        data: {
          action: "validate",
          ringWaveOffset: 1 * SEG,
          ringWaveSegment: SEG,
          ringWaveCycle: WAVE_CYCLE,
        },
      },
      // Col 2: branch A (top) + branch B (bottom)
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
        data: {
          action: "permissions",
          ringWaveOffset: 3 * SEG,
          ringWaveSegment: SEG,
          ringWaveCycle: WAVE_CYCLE,
        },
      },
      // Col 3: branch A (top) + branch B (bottom)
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
        data: {
          action: "audit",
          ringWaveOffset: 5 * SEG,
          ringWaveSegment: SEG,
          ringWaveCycle: WAVE_CYCLE,
        },
      },
      // Col 4: merge → sending
      {
        id: "sending",
        type: "running-inset",
        title: "Sending Email",
        position: { x: COL * 4, y: ROW_OFFSET },
        data: { action: "email_send" },
      },
      // Col 5–6: after running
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
      // Shared start
      {
        id: "e1",
        source: "start",
        target: "validate",
        type: "success",
        data: { waveOffset: 0 * SEG, waveSegment: SEG, waveCycle: WAVE_CYCLE },
      },
      // Branch A: validate → transform → enrich → sending (regular/pending path)
      { id: "e2a", source: "validate", target: "transform", type: "animated" },
      { id: "e3a", source: "transform", target: "enrich", type: "animated" },
      { id: "e4a", source: "enrich", target: "sending", type: "animated" },
      // Branch B: validate → permissions → audit → sending
      {
        id: "e2b",
        source: "validate",
        target: "permissions",
        type: "success",
        data: { waveOffset: 2 * SEG, waveSegment: SEG, waveCycle: WAVE_CYCLE },
      },
      {
        id: "e3b",
        source: "permissions",
        target: "audit",
        type: "success",
        data: { waveOffset: 4 * SEG, waveSegment: SEG, waveCycle: WAVE_CYCLE },
      },
      {
        id: "e4b",
        source: "audit",
        target: "sending",
        type: "running",
        data: { waveOffset: 6 * SEG, waveSegment: SEG, waveCycle: WAVE_CYCLE },
      },
      // After running node: no wave data
      { id: "e5", source: "sending", target: "notify", type: "animated" },
      { id: "e6", source: "notify", target: "done", type: "animated" },
    ],
  },
};
