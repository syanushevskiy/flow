import type { FlowDataExample } from "../types";

/**
 * Demonstrates the progress wave animation:
 * 1. A solid ring around every completed (success) node — edges flow into the ring.
 * 2. A running ring wave around the currently active node.
 * 3. A coordinated "comet" that travels from the start node, through every
 *    completed edge AND node ring, and ends at the running node — then repeats.
 *
 * Wave timing: the path is edge → ring → edge → ring → … → edge.
 * Each segment gets an equal time slice within the cycle so the comet speed
 * looks roughly constant.
 */

const WAVE_CYCLE = 4; // total cycle duration in seconds

// Path segments: e1 → ring(validate) → e2 → ring(transform) → e3 → ring(enrich) → e4
// 4 edges + 3 rings = 7 segments, each gets 1/7 of the cycle
const TOTAL_SEGMENTS = 7;
const SEG = 1 / TOTAL_SEGMENTS;

export const progressWaveWorkflow: FlowDataExample = {
  name: "Progress Wave",
  description:
    "Demonstrates two concurrent animations: a running-node ring wave and a comet that travels from start through completed edges and node rings to the running node.",
  data: {
    nodes: [
      {
        id: "start",
        type: "initiation",
        label: "Trigger",
        data: { trigger: "webhook" },
      },
      {
        id: "validate",
        type: "success",
        label: "Validate Input",
        data: {
          action: "validate",
          ringWaveOffset: 1 * SEG,
          ringWaveSegment: SEG,
          ringWaveCycle: WAVE_CYCLE,
        },
      },
      {
        id: "transform",
        type: "success",
        label: "Transform Data",
        data: {
          action: "transform",
          ringWaveOffset: 3 * SEG,
          ringWaveSegment: SEG,
          ringWaveCycle: WAVE_CYCLE,
        },
      },
      {
        id: "enrich",
        type: "success",
        label: "Enrich Payload",
        data: {
          action: "enrich",
          ringWaveOffset: 5 * SEG,
          ringWaveSegment: SEG,
          ringWaveCycle: WAVE_CYCLE,
        },
      },
      {
        id: "sending",
        type: "running",
        label: "Sending Email",
        data: { action: "email_send" },
      },
      {
        id: "notify",
        type: "regular",
        label: "Send Notification",
        data: { action: "notify" },
      },
      {
        id: "done",
        type: "ending",
        label: "Complete",
        data: { status: "done" },
      },
    ],
    edges: [
      // --- Wave path: start → validate → transform → enrich → sending ---
      // Edges occupy segments 0, 2, 4, 6 (even indices)
      {
        id: "e1",
        source: "start",
        target: "validate",
        type: "success",
        data: { waveOffset: 0 * SEG, waveSegment: SEG, waveCycle: WAVE_CYCLE },
      },
      {
        id: "e2",
        source: "validate",
        target: "transform",
        type: "success",
        data: { waveOffset: 2 * SEG, waveSegment: SEG, waveCycle: WAVE_CYCLE },
      },
      {
        id: "e3",
        source: "transform",
        target: "enrich",
        type: "success",
        data: { waveOffset: 4 * SEG, waveSegment: SEG, waveCycle: WAVE_CYCLE },
      },
      {
        id: "e4",
        source: "enrich",
        target: "sending",
        type: "running",
        data: { waveOffset: 6 * SEG, waveSegment: SEG, waveCycle: WAVE_CYCLE },
      },
      // --- After running node: no wave data ---
      { id: "e5", source: "sending", target: "notify", type: "animated" },
      { id: "e6", source: "notify", target: "done", type: "animated" },
    ],
  },
};
