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
    nodes: [
      {
        id: "ingest",
        type: "initiation",
        title: "Ingest Events",
        form: {
          schema: {
            type: "object",
            properties: {
              source: { type: "string", title: "Source", default: "kafka://events" },
            },
          },
        },
      },
      {
        id: "build-report",
        type: "regular",
        title: "Build Report",
        form: {
          schema: {
            type: "object",
            properties: {
              id: { type: "string", title: "Action ID", default: "report.build" },
              owner: { type: "string", title: "Owner", default: "data-platform" },
              schedule: { type: "string", title: "Schedule", default: "0 */6 * * *" },
              retries: { type: "string", title: "Retries", default: "3 (exponential backoff)" },
              timeout: { type: "string", title: "Timeout", default: "120s" },
              warehouse: { type: "string", title: "Warehouse", default: "analytics-xl" },
              sql: {
                type: "string",
                title: "SQL Query",
                default:
                  "SELECT customer_id,\n" +
                  "       region,\n" +
                  "       SUM(amount) AS total\n" +
                  "FROM   fact_sales\n" +
                  "WHERE  order_date >= $1\n" +
                  "GROUP  BY customer_id, region;",
              },
            },
          },
          uiSchema: {
            sql: { "ui:widget": "textarea", "ui:options": { language: "sql" } },
          },
        },
      },
      {
        id: "tag",
        type: "regular",
        title: "Tag Records",
        form: {
          schema: {
            type: "object",
            properties: {
              tag: { type: "string", title: "Tag", default: "reviewed" },
            },
          },
        },
      },
      {
        id: "publish",
        type: "ending",
        title: "Publish",
        status: "done",
        form: {
          schema: {
            type: "object",
            properties: {
              channel: { type: "string", title: "Channel", default: "s3://reports/daily" },
            },
          },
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
