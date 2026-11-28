import type { FlowDataExample } from "../types";

/**
 * Running nodes in a row, a failure branch that is being recovered, and a
 * running node on no path at all — the progress-wave cases a single
 * running node never shows.
 *
 *   feed → load (running) ┬→ transform (running) → store → done
 *                         └→ reject (failed) → recover (running)
 *
 *   watchdog (running)            — connected to nothing
 *
 *  - `load` is running *and* upstream of two more running nodes: the wave
 *    lands on it, and its circling swell carries it on to both branches.
 *  - The branch to `recover` runs over a failed edge and a failed ring.
 *  - `watchdog` has no incoming edge, so its ring simply keeps circling.
 */
export const waveRunningChain: FlowDataExample = {
  name: "Wave Running Chain",
  description:
    "Running nodes one after another, a failed branch that is being recovered, and a lone " +
    "running node. Shows the progress wave carrying on through a running ring, crossing failed " +
    "edges and rings, and circling a node that sits on no path.",
  data: {
    nodes: [
      { id: "feed", type: "initiation", title: "Feed" },
      { id: "load", type: "running", title: "Load", status: "running" },
      { id: "transform", type: "running", title: "Transform", status: "running" },
      { id: "store", type: "regular", title: "Store" },
      { id: "done", type: "ending", title: "Done", status: "done" },
      { id: "reject", type: "failed", title: "Reject", status: "failed" },
      { id: "recover", type: "running", title: "Recover", status: "running" },
      { id: "watchdog", type: "running", title: "Watchdog", status: "running" },
    ],
    edges: [
      { id: "feed->load", source: "feed", target: "load", type: "success" },
      { id: "load->transform", source: "load", target: "transform", type: "running" },
      { id: "transform->store", source: "transform", target: "store" },
      { id: "store->done", source: "store", target: "done" },
      { id: "load->reject", source: "load", target: "reject", type: "failed" },
      { id: "reject->recover", source: "reject", target: "recover", type: "running" },
    ],
  },
};
