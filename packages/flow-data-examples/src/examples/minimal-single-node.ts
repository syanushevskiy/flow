import type { FlowDataExample } from "../types";

export const minimalSingleNode: FlowDataExample = {
  name: "Minimal Single Node",
  description:
    "The simplest possible flow: a single regular node with no children, edges, or viewport.",
  data: {
    kind: "hierarchy",
    nodes: [
      {
        id: "solo",
        type: "regular",
        label: "Solo Node",
        data: {},
      },
    ],
  },
};
