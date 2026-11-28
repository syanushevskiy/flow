import type { FlowDataExample } from "../types";

/**
 * Two running nodes that share an upstream stretch — the progress wave
 * travels the shared part once and visibly *forks* where the paths part.
 *
 *   intake → parse ┬→ price (running)
 *                  └→ verify → archive → publish (running)
 *
 * `price` is the near anchor, `publish` the far one, so the same
 * wavefront lands on them at different moments. `archive` draws no ring:
 * the wave dips under it and resurfaces on the far side.
 */
export const waveFork: FlowDataExample = {
  name: "Wave Fork",
  description:
    "Two running nodes share the first stretch of their path. The progress wave travels it once, " +
    "forks after Parse, reaches Price first and Publish later — passing under the ring-less " +
    "Archive node on the way.",
  data: {
    nodes: [
      { id: "intake", type: "initiation", title: "Intake" },
      { id: "parse", type: "success", title: "Parse" },
      { id: "price", type: "running", title: "Price", status: "running" },
      { id: "verify", type: "success", title: "Verify" },
      { id: "archive", type: "regular", title: "Archive" },
      { id: "publish", type: "running", title: "Publish", status: "running" },
      { id: "done", type: "ending", title: "Done", status: "done" },
    ],
    edges: [
      { id: "intake->parse", source: "intake", target: "parse", type: "success" },
      { id: "parse->price", source: "parse", target: "price", type: "running" },
      { id: "parse->verify", source: "parse", target: "verify", type: "success" },
      { id: "verify->archive", source: "verify", target: "archive" },
      { id: "archive->publish", source: "archive", target: "publish" },
      { id: "price->done", source: "price", target: "done" },
      { id: "publish->done", source: "publish", target: "done" },
    ],
  },
};
