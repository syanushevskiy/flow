import type { FlowDataExample } from "../types";

/**
 * Hierarchy variant of {@link progressWaveWorkflow}.
 *
 * Pure hierarchy — no `edges` array. Both branches end at a `sending`
 * child so the editor derives `enrich → sending` and `audit → sending`
 * parent-child edges. The `sending` id intentionally appears twice; the
 * Branch A occurrence carries the `notify → done` continuation.
 *
 *   start → validate ┬─ transform → enrich → sending → notify → done
 *                    └─ permissions → audit → sending
 */

const WAVE_CYCLE = 4;
const TOTAL_SEGMENTS = 7;
const SEG = 1 / TOTAL_SEGMENTS;

export const progressWaveHierarchy: FlowDataExample = {
  name: "Progress Wave (Hierarchy)",
  description:
    "Hierarchy form of the progress wave workflow. Nodes use `children` only — no edges array. The `sending` node appears under both branches so positions and edges are derived from the tree.",
  data: {
    kind: "hierarchy",
    nodes: [
      {
        id: "start",
        type: "initiation",
        title: "Trigger",
        data: { trigger: "webhook" },
        children: [
          {
            id: "validate",
            type: "success",
            title: "Validate Input",
            data: {
              action: "validate",
              ringWaveOffset: 1 * SEG,
              ringWaveSegment: SEG,
              ringWaveCycle: WAVE_CYCLE,
            },
            children: [
              {
                id: "transform",
                type: "regular",
                title: "Transform Data",
                data: { action: "transform" },
                children: [
                  {
                    id: "enrich",
                    type: "regular",
                    title: "Enrich Payload",
                    data: { action: "enrich" },
                    children: [
                      {
                        id: "sending",
                        type: "running",
                        title: "Sending Email",
                        data: { action: "email_send" },
                        children: [
                          {
                            id: "notify",
                            type: "regular",
                            title: "Send Notification",
                            data: { action: "notify" },
                            children: [
                              {
                                id: "done",
                                type: "ending",
                                title: "Complete",
                                status: "done",
                                data: {},
                              },
                            ],
                          },
                        ],
                      },
                    ],
                  },
                ],
              },
              {
                id: "permissions",
                type: "success",
                title: "Check Permissions",
                data: {
                  action: "permissions",
                  ringWaveOffset: 3 * SEG,
                  ringWaveSegment: SEG,
                  ringWaveCycle: WAVE_CYCLE,
                },
                children: [
                  {
                    id: "audit",
                    type: "success",
                    title: "Audit Log",
                    data: {
                      action: "audit",
                      ringWaveOffset: 5 * SEG,
                      ringWaveSegment: SEG,
                      ringWaveCycle: WAVE_CYCLE,
                    },
                    children: [
                      {
                        id: "sending",
                        type: "running",
                        title: "Sending Email",
                        data: { action: "email_send" },
                      },
                    ],
                  },
                ],
              },
            ],
          },
        ],
      },
    ],
  },
};
