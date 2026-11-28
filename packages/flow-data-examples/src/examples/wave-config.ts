import type { FlowDataExample } from "../types";

/**
 * The progress wave as a host configures it: laid out top to bottom,
 * with outer status rings, and the wave drawn at its biggest — one and a
 * half times its designed size (`config.waveSize`). The same wave, three
 * settings away from the defaults.
 */
export const waveConfig: FlowDataExample = {
  name: "Wave Config",
  description:
    "Host-configured progress wave: vertical layout, outer status rings and waveSize 1.5 (the " +
    "biggest: 150% of the designed size). The wave enters each ring at the top and leaves at " +
    "the bottom.",
  config: { direction: "vertical", ringType: "outer", waveSize: 1.5 },
  data: {
    nodes: [
      { id: "start", type: "initiation", title: "Start" },
      { id: "check", type: "success", title: "Check" },
      { id: "run", type: "running", title: "Run", status: "running" },
      { id: "end", type: "ending", title: "End", status: "done" },
    ],
    edges: [
      { id: "start->check", source: "start", target: "check", type: "success" },
      { id: "check->run", source: "check", target: "run", type: "running" },
      { id: "run->end", source: "run", target: "end" },
    ],
  },
};
