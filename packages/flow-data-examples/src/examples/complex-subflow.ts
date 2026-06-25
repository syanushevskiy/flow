import type { FlowDataExample } from "../types";

/**
 * Subflow loaded when the user clicks the `ticket-detail` subflow node
 * in the Complex Workflow. The playground listens for `NODE_OPEN_CLICK`,
 * looks up this example by `subflowId`, and re-sends it with a
 * `parent` reference so the editor shows the back-to-parent pill.
 */
export const complexSubflow: FlowDataExample = {
  name: "Complex Subflow",
  description:
    "Nested flow representing the inside of a ticket-detail step. Loaded automatically when the `ticket-detail` subflow node in the Complex Workflow is clicked. The editor renders a back-to-parent pill (top-left) driven by the `parent` field the playground attaches when sending this document.",
  data: {
    nodes: [
      {
        id: "sf-start",
        type: "initiation",
        title: "Open Ticket",
        form: {
          schema: {
            type: "object",
            properties: {
              id: { type: "string", title: "Action ID", default: "ticket.open" },
              endpoint: { type: "string", title: "Endpoint", default: "GET /v1/tickets/:id" },
            },
          },
        },
      },
      {
        id: "sf-fetch",
        type: "success",
        title: "Fetch Details",
        form: {
          schema: {
            type: "object",
            properties: {
              id: { type: "string", title: "Action ID", default: "ticket.fetch_details" },
              sql: {
                type: "string",
                title: "SQL Query",
                default:
                  "SELECT t.id, t.subject, t.priority,\n" +
                  "       t.created_at, t.updated_at,\n" +
                  "       u.email AS opener\n" +
                  "FROM   tickets t\n" +
                  "JOIN   users u ON u.id = t.opened_by\n" +
                  "WHERE  t.id = $1;",
              },
            },
          },
          uiSchema: {
            sql: { "ui:widget": "textarea", "ui:options": { language: "sql" } },
          },
        },
      },
      {
        id: "sf-history",
        type: "regular",
        title: "Load History",
        form: {
          schema: {
            type: "object",
            properties: {
              id: { type: "string", title: "Action ID", default: "ticket.history" },
              sql: {
                type: "string",
                title: "SQL Query",
                default:
                  "SELECT h.action, h.actor_id,\n" +
                  "       h.created_at, h.note\n" +
                  "FROM   ticket_history h\n" +
                  "WHERE  h.ticket_id = $1\n" +
                  "ORDER  BY h.created_at ASC;",
              },
            },
          },
          uiSchema: {
            sql: { "ui:widget": "textarea", "ui:options": { language: "sql" } },
          },
        },
      },
      {
        id: "sf-comments",
        type: "running",
        title: "Stream Comments",
        form: {
          schema: {
            type: "object",
            properties: {
              id: { type: "string", title: "Action ID", default: "ticket.comments_stream" },
              endpoint: {
                type: "string",
                title: "Endpoint",
                default: "WS /v1/tickets/:id/comments",
              },
            },
          },
        },
      },
      {
        id: "sf-render",
        type: "regular",
        title: "Render Detail View",
        form: {
          schema: {
            type: "object",
            properties: {
              id: { type: "string", title: "Action ID", default: "ticket.render" },
              template: {
                type: "string",
                title: "Template",
                default: "ticket-detail.tsx",
              },
            },
          },
        },
      },
      {
        id: "sf-end",
        type: "ending",
        title: "Detail Ready",
        status: "ready",
        form: {
          schema: {
            type: "object",
            properties: {
              id: { type: "string", title: "Action ID", default: "ticket.detail_ready" },
              status: { type: "string", title: "Status", default: "ready" },
            },
          },
        },
      },
    ],
    edges: [
      { id: "sf-e1", source: "sf-start", target: "sf-fetch", type: "success" },
      { id: "sf-e2", source: "sf-fetch", target: "sf-history", type: "animated" },
      { id: "sf-e3", source: "sf-fetch", target: "sf-comments", type: "running" },
      { id: "sf-e4", source: "sf-history", target: "sf-render", type: "animated" },
      { id: "sf-e5", source: "sf-comments", target: "sf-render", type: "animated" },
      { id: "sf-e6", source: "sf-render", target: "sf-end", type: "success" },
    ],
  },
};
