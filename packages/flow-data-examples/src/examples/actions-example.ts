import type { FlowDataExample } from "../types";

/**
 * Showcases custom `actions` on nodes. Each node demonstrates a different
 * action count to exercise all rendering paths:
 *
 * - **1 action** → single left-bottom button
 * - **2 actions** → left-bottom + right-bottom buttons
 * - **4 actions** → left-bottom button + "Actions" overflow dropdown
 *
 * When `actions` are present on a node, they replace the default mode-based
 * buttons (Display / Settings / Submit etc.). Clicking a custom action
 * emits a `NODE_ACTION_CLICK` event with the `nodeId` and `actionId` to
 * the host.
 */
export const actionsExample: FlowDataExample = {
  name: "Custom Actions",
  description:
    "3-node workflow demonstrating custom action buttons: single action, two actions, and an overflow dropdown with four actions.",
  data: {
    kind: "hierarchy",
    nodes: [
      {
        id: "single",
        type: "initiation",
        label: "Single Action",
        data: {},
        actions: [{ actionId: "export", label: "Export", icon: "download" }],
      },
      {
        id: "pair",
        type: "regular",
        label: "Two Actions",
        data: {},
        actions: [
          { actionId: "run", label: "Run", icon: "play" },
          { actionId: "configure", label: "Configure", icon: "settings" },
        ],
      },
      {
        id: "overflow",
        type: "ending",
        label: "Many Actions",
        data: {},
        actions: [
          { actionId: "approve", label: "Approve", icon: "check" },
          { actionId: "reject", label: "Reject", icon: "x" },
          { actionId: "escalate", label: "Escalate", icon: "zap" },
          { actionId: "download", label: "Download", icon: "download" },
        ],
      },
    ],
    edges: [
      { id: "e1", source: "single", target: "pair" },
      { id: "e2", source: "pair", target: "overflow" },
    ],
  },
};
