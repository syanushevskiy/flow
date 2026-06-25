import type { FlowDataExample } from "../types";

/**
 * Showcases the vertical-layout appendix width policy: a side-attached
 * appendix sizes to its content between 1× and 3× the node width
 * (`min-w-full … max-w-[300%]`, mirrored by `estimateAppendixWidth`'s ELK
 * reservation). Loads in `direction: "vertical"` so the appendices sit to
 * the right — toggle the Appendix toolbar button to reveal them:
 *
 *  - `wide-query` carries a single long SQL line → its appendix grows
 *    toward the 3× cap.
 *  - `narrow-meta` carries short rows → its appendix stays at 1× (node
 *    width), proving the growth is content-driven, not blanket.
 */
export const wideAppendixVertical: FlowDataExample = {
  name: "Wide Appendix (Vertical)",
  description:
    "Vertical layout where side appendices size to content (1×–3× node width). The 'Build Report' node has a long single-line SQL query that stretches its appendix toward the 3× cap, while 'Tag Records' keeps a node-width appendix. Toggle the Appendix toolbar button to compare.",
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
        id: "wide-query",
        type: "regular",
        title: "Build Report",
        form: {
          schema: {
            type: "object",
            properties: {
              id: { type: "string", title: "Action ID", default: "report.build" },
              sql: {
                type: "string",
                title: "SQL Query",
                default:
                  "SELECT customer_id, region, SUM(amount) AS total, COUNT(*) AS orders FROM fact_sales WHERE order_date >= $1 GROUP BY customer_id, region ORDER BY total DESC;",
              },
            },
          },
          uiSchema: {
            sql: { "ui:widget": "textarea", "ui:options": { language: "sql" } },
          },
        },
      },
      {
        id: "narrow-meta",
        type: "regular",
        title: "Tag Records",
        form: {
          schema: {
            type: "object",
            properties: {
              id: { type: "string", title: "Action ID", default: "records.tag" },
              tag: { type: "string", title: "Tag", default: "reviewed" },
            },
          },
        },
      },
      {
        id: "done",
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
      { id: "e1", source: "ingest", target: "wide-query" },
      { id: "e2", source: "wide-query", target: "narrow-meta", type: "success" },
      { id: "e3", source: "narrow-meta", target: "done", type: "success" },
    ],
  },
};
