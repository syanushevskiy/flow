import type { FlowDataExample } from "../types";

/**
 * Repro for the "tall appendix" edge/connector bug. In vertical layout the
 * appendix sits to the right of the node; when it has enough rows to be
 * *taller than the node body*, the appendix-aware layout inflates the
 * node's ELK box height by the overhang. That pushes the node's SOUTH
 * (outgoing) port into the bbox interior, so:
 *
 *   1. the edge leaving the tall node starts at the wrong place / routes
 *      around the inflated box instead of dropping straight from the body
 *      bottom, and
 *   2. the "thought-bubble" connector (node ↔ appendix) is centred on the
 *      tall appendix, so it points into empty space beside the node.
 *
 * `build-report` is the tall node: 7 appendix rows including a multi-line
 * SQL block, well past the 80px node height. Toggle the Appendix button to
 * see the connector/edge behaviour with the panel shown vs hidden.
 */
export const tallAppendixVertical: FlowDataExample = {
  name: "Tall Appendix (Vertical)",
  description:
    "Vertical layout with a node whose appendix is taller than the node body (7 rows + multi-line SQL). Exercises edge-start and thought-line positioning when the appendix overhangs below the node. Toggle Appendix to compare shown vs hidden.",
  config: { direction: "vertical" },
  data: {
    kind: "hierarchy",
    nodes: [
      {
        id: "ingest",
        type: "initiation",
        title: "Ingest Events",
        data: {
          source: { label: "Source", value: "kafka://events", type: "text" },
        },
      },
      {
        id: "build-report",
        type: "regular",
        title: "Build Report",
        data: {
          id: { label: "Action ID", value: "report.build", type: "text" },
          owner: { label: "Owner", value: "data-platform", type: "text" },
          schedule: { label: "Schedule", value: "0 */6 * * *", type: "text" },
          retries: { label: "Retries", value: "3 (exponential backoff)", type: "text" },
          timeout: { label: "Timeout", value: "120s", type: "text" },
          warehouse: { label: "Warehouse", value: "analytics-xl", type: "text" },
          sql: {
            label: "SQL Query",
            value:
              "SELECT customer_id,\n" +
              "       region,\n" +
              "       SUM(amount) AS total\n" +
              "FROM   fact_sales\n" +
              "WHERE  order_date >= $1\n" +
              "GROUP  BY customer_id, region;",
            type: "sql",
          },
        },
      },
      {
        id: "tag",
        type: "regular",
        title: "Tag Records",
        data: {
          tag: { label: "Tag", value: "reviewed", type: "text" },
        },
      },
      {
        id: "publish",
        type: "ending",
        title: "Publish",
        status: "done",
        data: {
          channel: { label: "Channel", value: "s3://reports/daily", type: "text" },
        },
      },
    ],
    edges: [
      { id: "e1", source: "ingest", target: "build-report" },
      { id: "e2", source: "build-report", target: "tag", type: "success" },
      { id: "e3", source: "tag", target: "publish", type: "success" },
    ],
  },
};
