import type { FlowDataExample } from "../types";

export const complexWorkflow: FlowDataExample = {
  name: "Complex Workflow",
  description:
    "20-node complex workflow demonstrating all node types (initiation, regular, running, ending, failed) and all edge types (animated, success, running, failed). Shows parallel branches and error paths.",
  data: {
    kind: "hierarchy",
    nodes: [
      // Entry
      {
        id: "trigger",
        type: "initiation",
        label: "API Trigger",
        data: { trigger: "api_call" },
      },
      {
        id: "validate",
        type: "regular",
        label: "Validate Request",
        data: { action: "validate" },
      },
      {
        id: "auth",
        type: "regular",
        label: "Authenticate",
        data: { action: "auth_check" },
      },
      {
        id: "auth-fail",
        type: "failed",
        label: "Auth Failed",
        data: { error: "unauthorized" },
      },
      {
        id: "route",
        type: "regular",
        label: "Route Request",
        data: { action: "router" },
      },
      // Branch A: Order Processing
      {
        id: "order-start",
        type: "regular",
        label: "Start Order",
        data: { action: "create_order" },
      },
      {
        id: "inventory",
        type: "running",
        label: "Check Inventory",
        data: { action: "inventory_check" },
      },
      {
        id: "payment",
        type: "regular",
        label: "Process Payment",
        data: { action: "payment" },
      },
      {
        id: "payment-fail",
        type: "failed",
        label: "Payment Failed",
        data: { error: "declined" },
      },
      {
        id: "ship",
        type: "regular",
        label: "Ship Order",
        data: { action: "shipping" },
      },
      {
        id: "order-done",
        type: "ending",
        label: "Order Complete",
        data: { status: "completed" },
      },
      // Branch B: Support Ticket
      {
        id: "ticket-start",
        type: "regular",
        label: "Create Ticket",
        data: { action: "create_ticket" },
      },
      {
        id: "classify",
        type: "regular",
        label: "Classify Issue",
        data: { action: "classify" },
      },
      {
        id: "assign",
        type: "running",
        label: "Assign Agent",
        data: { action: "assign_agent" },
      },
      {
        id: "resolve",
        type: "regular",
        label: "Resolve Issue",
        data: { action: "resolve" },
      },
      {
        id: "escalate",
        type: "failed",
        label: "Escalation Failed",
        data: { error: "timeout" },
      },
      {
        id: "ticket-done",
        type: "ending",
        label: "Ticket Closed",
        data: { status: "closed" },
      },
      // Merge path
      {
        id: "notify",
        type: "regular",
        label: "Send Notification",
        data: { action: "notify" },
      },
      {
        id: "audit-log",
        type: "regular",
        label: "Audit Log",
        data: { action: "log" },
      },
      {
        id: "final-end",
        type: "ending",
        label: "Flow Complete",
        data: { status: "done" },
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
