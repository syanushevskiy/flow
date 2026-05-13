import type { FlowDataExample } from "../types";

export const complexWorkflow: FlowDataExample = {
  name: "Complex Workflow",
  description:
    "20-node complex workflow demonstrating all node types (initiation, regular, running, ending, failed) and all edge types (animated, success, running, failed). Shows parallel branches and error paths. Three nodes (Validate Request, Authenticate, Process Payment) carry structured `{label, value, type}` appendix entries — toggle the Appendix toolbar button (or a node-level toggle) to see SQL and metadata rows render with preserved newlines.",
  data: {
    kind: "hierarchy",
    nodes: [
      // Entry
      {
        id: "trigger",
        type: "initiation",
        title: "API Trigger",
        data: { trigger: "api_call" },
      },
      {
        id: "validate",
        type: "regular",
        title: "Validate Request",
        data: {
          sql: {
            label: "SQL Query",
            value: 'Select * from\nUsers\nWHERE user = "Vlad"',
            type: "pre",
          },
          id: {
            label: "Action ID",
            value: "validation",
            type: "text",
          },
        },
      },
      {
        id: "auth",
        type: "regular",
        title: "Authenticate",
        data: {
          id: { label: "Action ID", value: "auth_check", type: "text" },
          headers: {
            label: "Required headers",
            value: "Authorization: Bearer <token>\nX-Tenant-Id: <uuid>",
            type: "pre",
          },
        },
      },
      {
        id: "auth-fail",
        type: "failed",
        title: "Auth Failed",
        data: { error: "unauthorized" },
      },
      {
        id: "route",
        type: "regular",
        title: "Route Request",
        data: { action: "router" },
      },
      // Branch A: Order Processing
      {
        id: "order-start",
        type: "regular",
        title: "Start Order",
        data: { action: "create_order" },
      },
      {
        id: "inventory",
        type: "running",
        title: "Check Inventory",
        data: { action: "inventory_check" },
      },
      {
        id: "payment",
        type: "regular",
        title: "Process Payment",
        data: {
          id: { label: "Action ID", value: "payment", type: "text" },
          sql: {
            label: "Reservation",
            value: "INSERT INTO payments\n  (order_id, amount)\nVALUES ($1, $2);",
            type: "pre",
          },
        },
      },
      {
        id: "payment-fail",
        type: "failed",
        title: "Payment Failed",
        data: { error: "declined" },
      },
      {
        id: "ship",
        type: "regular",
        title: "Ship Order",
        data: { action: "shipping" },
      },
      {
        id: "order-done",
        type: "ending",
        title: "Order Complete",
        status: "completed",
        data: {},
      },
      // Branch B: Support Ticket
      {
        id: "ticket-start",
        type: "regular",
        title: "Create Ticket",
        data: { action: "create_ticket" },
      },
      {
        id: "classify",
        type: "regular",
        title: "Classify Issue",
        data: { action: "classify" },
      },
      {
        id: "assign",
        type: "running",
        title: "Assign Agent",
        data: { action: "assign_agent" },
      },
      {
        id: "resolve",
        type: "regular",
        title: "Resolve Issue",
        data: { action: "resolve" },
      },
      {
        id: "escalate",
        type: "failed",
        title: "Escalation Failed",
        data: { error: "timeout" },
      },
      {
        id: "ticket-done",
        type: "ending",
        title: "Ticket Closed",
        status: "closed",
        data: {},
      },
      // Merge path
      {
        id: "notify",
        type: "regular",
        title: "Send Notification",
        data: { action: "notify" },
      },
      {
        id: "audit-log",
        type: "regular",
        title: "Audit Log",
        data: { action: "log" },
      },
      {
        id: "final-end",
        type: "ending",
        title: "Flow Complete",
        status: "done",
        data: {},
      },
    ],
    edges: [
      // Entry path
      { id: "e1", source: "trigger", target: "validate", type: "success" },
      { id: "e2", source: "validate", target: "auth", type: "success" },
      { id: "e3", source: "auth", target: "auth-fail", type: "failed" },
      { id: "e4", source: "auth", target: "route", type: "success" },
      // Branch A
      { id: "e5", source: "route", target: "order-start", type: "animated" },
      {
        id: "e7",
        source: "order-start",
        target: "inventory",
        type: "animated",
      },
      { id: "e8", source: "inventory", target: "payment", type: "running" },
      { id: "e9", source: "payment", target: "payment-fail", type: "failed" },
      { id: "e10", source: "payment", target: "ship", type: "success" },
      { id: "e11", source: "ship", target: "order-done", type: "success" },
      // Branch B
      {
        id: "e6",
        source: "route",
        target: "ticket-start",
        type: "animated",
      },
      {
        id: "e12",
        source: "ticket-start",
        target: "classify",
        type: "animated",
      },
      { id: "e13", source: "classify", target: "assign", type: "animated" },
      { id: "e14", source: "assign", target: "resolve", type: "running" },
      { id: "e15", source: "assign", target: "escalate", type: "failed" },
      { id: "e16", source: "resolve", target: "ticket-done", type: "success" },
      // Merge
      { id: "e17", source: "order-done", target: "notify", type: "animated" },
      {
        id: "e18",
        source: "ticket-done",
        target: "notify",
        type: "animated",
      },
      { id: "e19", source: "notify", target: "audit-log", type: "animated" },
      { id: "e20", source: "audit-log", target: "final-end", type: "success" },
    ],
  },
};
