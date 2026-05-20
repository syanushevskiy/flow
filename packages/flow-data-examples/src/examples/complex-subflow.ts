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
    kind: "hierarchy",
    nodes: [
      {
        id: "sf-start",
        type: "initiation",
        title: "Open Ticket",
        data: {
          id: { label: "Action ID", value: "ticket.open", type: "text" },
          endpoint: { label: "Endpoint", value: "GET /v1/tickets/:id", type: "text" },
        },
      },
      {
        id: "sf-fetch",
        type: "success",
        title: "Fetch Details",
        data: {
          id: { label: "Action ID", value: "ticket.fetch_details", type: "text" },
          sql: {
            label: "SQL Query",
            value:
              "SELECT t.id, t.subject, t.priority,\n" +
              "       t.created_at, t.updated_at,\n" +
              "       u.email AS opener\n" +
              "FROM   tickets t\n" +
              "JOIN   users u ON u.id = t.opened_by\n" +
              "WHERE  t.id = $1;",
            type: "sql",
          },
        },
      },
      {
        id: "sf-history",
        type: "regular",
        title: "Load History",
        data: {
          id: { label: "Action ID", value: "ticket.history", type: "text" },
          sql: {
            label: "SQL Query",
            value:
              "SELECT h.action, h.actor_id,\n" +
              "       h.created_at, h.note\n" +
              "FROM   ticket_history h\n" +
              "WHERE  h.ticket_id = $1\n" +
              "ORDER  BY h.created_at ASC;",
            type: "sql",
          },
        },
      },
      {
        id: "sf-comments",
        type: "running",
        title: "Stream Comments",
        data: {
          id: { label: "Action ID", value: "ticket.comments_stream", type: "text" },
          endpoint: { label: "Endpoint", value: "WS /v1/tickets/:id/comments", type: "text" },
        },
      },
      {
        id: "sf-render",
        type: "regular",
        title: "Render Detail View",
        data: {
          id: { label: "Action ID", value: "ticket.render", type: "text" },
          template: {
            label: "Template",
            value: "ticket-detail.tsx",
            type: "text",
          },
        },
      },
      {
        id: "sf-end",
        type: "ending",
        title: "Detail Ready",
        status: "ready",
        data: {
          id: { label: "Action ID", value: "ticket.detail_ready", type: "text" },
          status: { label: "Status", value: "ready", type: "text" },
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
