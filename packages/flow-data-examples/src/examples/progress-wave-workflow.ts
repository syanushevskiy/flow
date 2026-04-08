import type { FlowDataExample } from "../types";

/**
 * Demonstrates the progress wave animation with parallel branches:
 * 1. A solid ring around every completed (success) node — edges flow into the ring.
 * 2. A running ring wave around the currently active node.
 * 3. A coordinated "comet" that travels from the start node, through every
 *    completed edge AND node ring, and ends at the running node — then repeats.
 *
 * After validation the flow splits into two parallel branches:
 *   Branch A (top):    Transform Data → Enrich Payload
 *   Branch B (bottom): Check Permissions → Audit Log
 * Both branches merge into the running "Sending Email" node.
 *
 * Each branch has its own comet path with identical timing so the
 * two comets travel in parallel.
 */

const WAVE_CYCLE = 4; // total cycle duration in seconds

// Each branch: 4 edges + 3 rings = 7 segments
const TOTAL_SEGMENTS = 7;
const SEG = 1 / TOTAL_SEGMENTS;

// Layout constants
const COL = 350; // horizontal spacing between columns
const ROW_OFFSET = 200; // vertical offset for parallel branches

export const progressWaveWorkflow: FlowDataExample = {
  name: "Progress Wave",
  description:
    "Demonstrates progress wave animation with two parallel branches. Each branch has its own comet traveling through completed edges and node rings.",
  data: {
    nodes: [
      { id: "start", type: "initiation", label: "Trigger", data: { trigger: "webhook" } },
      { id: "validate", type: "success", label: "Validate Input", data: { action: "validate" } },
      // Branch A
      { id: "transform", type: "success", label: "Transform Data", data: { action: "transform" } },
      { id: "enrich", type: "success", label: "Enrich Payload", data: { action: "enrich" } },
      // Branch B
      {
        id: "permissions",
        type: "success",
        label: "Check Permissions",
        data: { action: "permissions" },
      },
      { id: "audit", type: "success", label: "Audit Log", data: { action: "audit" } },
      // Merge
      { id: "sending", type: "running", label: "Sending Email", data: { action: "email_send" } },
      { id: "notify", type: "regular", label: "Send Notification", data: { action: "notify" } },
      { id: "done", type: "ending", label: "Complete", data: { status: "done" } },
    ],
    flatNodes: [
      // Col 0: start
      {
        id: "start",
        type: "initiation",
        position: { x: 0, y: ROW_OFFSET },
        data: { label: "Trigger", trigger: "webhook" },
      },
      // Col 1: validate (shared)
      {
        id: "validate",
        type: "success",
        position: { x: COL, y: ROW_OFFSET },
        data: {
          label: "Validate Input",
          action: "validate",
          ringWaveOffset: 1 * SEG,
          ringWaveSegment: SEG,
          ringWaveCycle: WAVE_CYCLE,
        },
      },
      // Col 2: branch A (top) + branch B (bottom)
      {
        id: "transform",
        type: "success",
        position: { x: COL * 2, y: 0 },
        data: {
          label: "Transform Data",
          action: "transform",
          ringWaveOffset: 3 * SEG,
          ringWaveSegment: SEG,
          ringWaveCycle: WAVE_CYCLE,
        },
      },
      {
        id: "permissions",
        type: "success",
        position: { x: COL * 2, y: ROW_OFFSET * 2 },
        data: {
          label: "Check Permissions",
          action: "permissions",
          ringWaveOffset: 3 * SEG,
          ringWaveSegment: SEG,
          ringWaveCycle: WAVE_CYCLE,
        },
      },
      // Col 3: branch A (top) + branch B (bottom)
      {
        id: "enrich",
        type: "success",
        position: { x: COL * 3, y: 0 },
        data: {
          label: "Enrich Payload",
          action: "enrich",
          ringWaveOffset: 5 * SEG,
          ringWaveSegment: SEG,
          ringWaveCycle: WAVE_CYCLE,
        },
      },
      {
        id: "audit",
        type: "success",
        position: { x: COL * 3, y: ROW_OFFSET * 2 },
        data: {
          label: "Audit Log",
          action: "audit",
          ringWaveOffset: 5 * SEG,
          ringWaveSegment: SEG,
          ringWaveCycle: WAVE_CYCLE,
        },
      },
      // Col 4: merge → sending
      {
        id: "sending",
        type: "running",
        position: { x: COL * 4, y: ROW_OFFSET },
        data: { label: "Sending Email", action: "email_send" },
      },
      // Col 5–6: after running
      {
        id: "notify",
        type: "regular",
        position: { x: COL * 5, y: ROW_OFFSET },
        data: { label: "Send Notification", action: "notify" },
      },
      {
        id: "done",
        type: "ending",
        position: { x: COL * 6, y: ROW_OFFSET },
        data: { label: "Complete", status: "done" },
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
      // Branch A: validate → transform → enrich → sending
      {
        id: "e2a",
        source: "validate",
        target: "transform",
        type: "success",
        data: { waveOffset: 2 * SEG, waveSegment: SEG, waveCycle: WAVE_CYCLE },
      },
      {
        id: "e3a",
        source: "transform",
        target: "enrich",
        type: "success",
        data: { waveOffset: 4 * SEG, waveSegment: SEG, waveCycle: WAVE_CYCLE },
      },
      {
        id: "e4a",
        source: "enrich",
        target: "sending",
        type: "running",
        data: { waveOffset: 6 * SEG, waveSegment: SEG, waveCycle: WAVE_CYCLE },
      },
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
