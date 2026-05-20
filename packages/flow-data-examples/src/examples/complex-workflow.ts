import type { FlowDataExample } from "../types";

// Coordinated progress wave: one segment per edge AND one per ring-bearing
// node on the comet path, so the dot flows continuously — along an edge,
// around the destination ring, onto the next edge. Layout:
//
//   slot  0   1     2   3     4   5     6   7           8   9              10  11
//   trig→val ring→ aut ring→ rou ring→ {e5,e6} {os,ts}→ {e7,e12} {inv,cls}→ e13 asn
//                  pre-split (shared 0..5)    │ branch A ends at slot 9
//                                              └─ branch B continues to slot 11
//
// Branch B is the longest with 12 segments; branches share post-split slots
// 6..9 so the two comets emerge from `route` in parallel.
const WAVE_CYCLE = 6;
const WAVE_SLOTS = 12;
const SEG = 1 / WAVE_SLOTS;
const ringWave = (slot: number) => ({
  ringWaveOffset: slot * SEG,
  ringWaveSegment: SEG,
  ringWaveCycle: WAVE_CYCLE,
});

export const complexWorkflow: FlowDataExample = {
  name: "Complex Workflow",
  description:
    "20-node complex workflow demonstrating all node types (initiation, regular, running, ending, failed) and all edge types (animated, success, running, failed). Every node carries structured `{label, value, type}` appendix entries — toggle the Appendix toolbar button (or a node-level toggle) to see SQL, metadata and config rows render. Five of the SQL entries span ~10 lines to exercise the pre-formatted block layout and the appendix-aware ELK height reservation.",
  // Example-level config applied on load via `sync-from-iframe`.
  // Any omitted field falls back to `DEFAULT_FLOW_CONFIG`
  // (`packages/editor/src/stores/flow-config.defaults.ts`):
  // direction=horizontal, edgeRouting=SPLINES, ringType=inset,
  // darkMode=false. The ring-type / routing / direction / dark-mode
  // controls in LayoutControls reflect these values on load and can
  // flip them live thereafter. Ring style is global — there are no
  // per-type defaults; even `*-inset` node types obey the global value.
  config: {},
  data: {
    kind: "hierarchy",
    nodes: [
      // Entry
      {
        id: "trigger",
        type: "initiation",
        title: "API Trigger",
        data: {
          id: { label: "Action ID", value: "trigger.api", type: "text" },
          endpoint: { label: "Endpoint", value: "POST /v1/workflow", type: "text" },
        },
      },
      {
        id: "validate",
        type: "success",
        title: "Validate Request",
        data: {
          id: { label: "Action ID", value: "validation", type: "text" },
          sql: {
            label: "SQL Query",
            value:
              "SELECT u.id, u.email, u.tenant_id,\n" +
              "       r.role, r.granted_at,\n" +
              "       q.daily_used, q.daily_limit\n" +
              "FROM   users u\n" +
              "JOIN   user_roles r\n" +
              "  ON   r.user_id = u.id\n" +
              "JOIN   quotas q\n" +
              "  ON   q.user_id = u.id\n" +
              "WHERE  u.email = $1\n" +
              "  AND  u.active = true;",
            type: "sql",
          },
          ...ringWave(1),
        },
      },
      {
        id: "auth",
        type: "success",
        title: "Authenticate",
        data: {
          id: { label: "Action ID", value: "auth_check", type: "text" },
          headers: {
            label: "Required headers",
            value: "Authorization: Bearer <token>\nX-Tenant-Id: <uuid>\nX-Trace-Id: <uuid>",
            type: "pre",
          },
          ...ringWave(3),
        },
      },
      {
        id: "auth-fail",
        type: "failed",
        title: "Auth Failed",
        data: {
          id: { label: "Action ID", value: "auth_fail", type: "text" },
          error: { label: "Error", value: "unauthorized", type: "text" },
        },
      },
      {
        id: "route",
        type: "success",
        title: "Route Request",
        data: {
          id: { label: "Action ID", value: "router", type: "text" },
          routes: {
            label: "Routes",
            value:
              "order   -> /branches/order\n" +
              "ticket  -> /branches/support\n" +
              "default -> /branches/fallback",
            type: "pre",
          },
          ...ringWave(5),
        },
      },
      // Branch A: Order Processing
      {
        id: "order-start",
        type: "success",
        title: "Start Order",
        data: {
          id: { label: "Action ID", value: "create_order", type: "text" },
          sql: {
            label: "SQL Query",
            value:
              "INSERT INTO orders\n" +
              "  (user_id, tenant_id, items, total, currency, status)\n" +
              "VALUES\n" +
              "  ($1, $2, $3, $4, $5, 'pending')\n" +
              "RETURNING id;",
            type: "sql",
          },
          ...ringWave(7),
        },
      },
      {
        id: "inventory",
        type: "running",
        title: "Check Inventory",
        data: {
          id: { label: "Action ID", value: "inventory_check", type: "text" },
          sql: {
            label: "SQL Query",
            value:
              "SELECT s.sku, s.warehouse_id,\n" +
              "       s.on_hand, s.reserved,\n" +
              "       (s.on_hand - s.reserved) AS available\n" +
              "FROM   stock s\n" +
              "JOIN   order_items oi\n" +
              "  ON   oi.sku = s.sku\n" +
              "WHERE  oi.order_id = $1\n" +
              "  AND  (s.on_hand - s.reserved) > 0\n" +
              "ORDER  BY available DESC\n" +
              "FOR    UPDATE SKIP LOCKED;",
            type: "sql",
          },
          ...ringWave(9),
        },
      },
      {
        id: "payment",
        type: "regular",
        title: "Process Payment",
        data: {
          id: { label: "Action ID", value: "payment", type: "text" },
          sql: {
            label: "SQL Query",
            value:
              "BEGIN;\n" +
              "  INSERT INTO payments\n" +
              "    (order_id, amount, currency, provider)\n" +
              "  VALUES ($1, $2, $3, 'stripe')\n" +
              "  RETURNING id, charge_token;\n" +
              "\n" +
              "  UPDATE orders\n" +
              "  SET    status = 'paid'\n" +
              "  WHERE  id = $1;\n" +
              "COMMIT;",
            type: "sql",
          },
        },
      },
      {
        id: "payment-fail",
        type: "failed",
        title: "Payment Failed",
        data: {
          id: { label: "Action ID", value: "payment_decline", type: "text" },
          error: { label: "Error", value: "card declined (insufficient_funds)", type: "text" },
        },
      },
      {
        id: "ship",
        type: "regular",
        title: "Ship Order",
        data: {
          id: { label: "Action ID", value: "shipping", type: "text" },
          endpoint: { label: "Carrier API", value: "POST /carriers/labels", type: "text" },
        },
      },
      {
        id: "order-done",
        type: "ending",
        title: "Order Complete",
        status: "completed",
        data: {
          id: { label: "Action ID", value: "order_complete", type: "text" },
          status: { label: "Status", value: "completed", type: "text" },
        },
      },
      // Branch B: Support Ticket
      {
        id: "ticket-start",
        type: "success",
        title: "Create Ticket",
        data: {
          id: { label: "Action ID", value: "create_ticket", type: "text" },
          sql: {
            label: "SQL Query",
            value:
              "INSERT INTO support_tickets\n" +
              "  (user_id, category, priority, body)\n" +
              "VALUES\n" +
              "  ($1, $2, $3, $4);",
            type: "sql",
          },
          ...ringWave(7),
        },
      },
      {
        id: "classify",
        type: "success",
        title: "Classify Issue",
        data: {
          id: { label: "Action ID", value: "classify", type: "text" },
          model: { label: "Model", value: "support-classifier-v3", type: "text" },
          ...ringWave(9),
        },
      },
      {
        id: "assign",
        type: "success",
        title: "Assign Agent",
        data: {
          id: { label: "Action ID", value: "assign_agent", type: "text" },
          sql: {
            label: "SQL Query",
            value:
              "SELECT a.id, a.name, a.team,\n" +
              "       a.active_tickets,\n" +
              "       a.weekly_capacity,\n" +
              "       (a.weekly_capacity - a.active_tickets) AS slots\n" +
              "FROM   agents a\n" +
              "WHERE  a.skills @> $1::text[]\n" +
              "  AND  a.online = true\n" +
              "  AND  a.active_tickets < a.weekly_capacity\n" +
              "ORDER  BY slots DESC, a.last_assigned_at ASC\n" +
              "LIMIT  1;",
            type: "sql",
          },
          ...ringWave(11),
        },
      },
      // "Resolve Issue" is itself a multi-step flow — model it as a
      // subflow node so the user can drill into the resolution path.
      // `status: "running"` makes the ring blue and animates the wave
      // while the inner subflow is executing.
      {
        id: "resolve",
        type: "subflow",
        title: "Resolve Issue",
        status: "running",
        data: {
          subflowId: "complex-subflow",
          subTitle: "subflow",
          status: "running",
          id: { label: "Action ID", value: "resolve", type: "text" },
          notes: {
            label: "Resolution notes",
            value: "Multi-step diagnosis — click to drill in.",
            type: "text",
          },
        },
      },
      {
        id: "escalate",
        type: "failed",
        title: "Escalation Failed",
        data: {
          id: { label: "Action ID", value: "escalation", type: "text" },
          error: { label: "Error", value: "timeout (no manager response)", type: "text" },
        },
      },
      {
        id: "ticket-done",
        type: "ending",
        title: "Ticket Closed",
        status: "closed",
        data: {
          id: { label: "Action ID", value: "ticket_close", type: "text" },
          status: { label: "Status", value: "closed", type: "text" },
        },
      },
      // Merge path
      {
        id: "notify",
        type: "regular",
        title: "Send Notification",
        data: {
          id: { label: "Action ID", value: "notify", type: "text" },
          template: {
            label: "Template",
            value: "{{user.name}}, your request {{ref}} is complete.",
            type: "pre",
          },
        },
      },
      {
        id: "audit-log",
        type: "regular",
        title: "Audit Log",
        data: {
          id: { label: "Action ID", value: "audit", type: "text" },
          sql: {
            label: "SQL Query",
            value:
              "INSERT INTO audit_log\n" +
              "  (request_id, actor_id, tenant_id,\n" +
              "   action, resource, outcome, payload,\n" +
              "   created_at)\n" +
              "VALUES\n" +
              "  ($1, $2, $3,\n" +
              "   $4, $5, $6, $7::jsonb,\n" +
              "   now())\n" +
              "RETURNING id;",
            type: "sql",
          },
        },
      },
      {
        id: "final-end",
        type: "ending",
        title: "Flow Complete",
        status: "done",
        data: {
          id: { label: "Action ID", value: "complete", type: "text" },
          summary: { label: "Summary", value: "All branches concluded.", type: "text" },
        },
      },
    ],
    edges: (() => {
      // Edges occupy the even slots (0, 2, 4, …); ring-bearing nodes
      // (defined above with `ringWave`) occupy the odd slots between
      // them so the comet animates: edge → ring → edge → ring → … with
      // no visual gap. See the diagram at the top of this file.
      const wave = (slot: number) => ({
        waveOffset: slot * SEG,
        waveSegment: SEG,
        waveCycle: WAVE_CYCLE,
      });
      return [
        // Entry path — edges at slots 0, 2, 4 (rings 1, 3, 5 sit between)
        { id: "e1", source: "trigger", target: "validate", type: "success", data: wave(0) },
        { id: "e2", source: "validate", target: "auth", type: "success", data: wave(2) },
        { id: "e3", source: "auth", target: "auth-fail", type: "failed" },
        { id: "e4", source: "auth", target: "route", type: "success", data: wave(4) },
        // Branch A — edges at slots 6, 8 (rings 7, 9 between); ends at running `inventory`.
        { id: "e5", source: "route", target: "order-start", type: "success", data: wave(6) },
        {
          id: "e7",
          source: "order-start",
          target: "inventory",
          type: "success",
          data: wave(8),
        },
        { id: "e8", source: "inventory", target: "payment", type: "animated" },
        { id: "e9", source: "payment", target: "payment-fail", type: "failed" },
        { id: "e10", source: "payment", target: "ship", type: "animated" },
        { id: "e11", source: "ship", target: "order-done", type: "animated" },
        // Branch B — edges at slots 6, 8, 10 (rings 7, 9, 11 between); ends at running `assign`.
        {
          id: "e6",
          source: "route",
          target: "ticket-start",
          type: "success",
          data: wave(6),
        },
        {
          id: "e12",
          source: "ticket-start",
          target: "classify",
          type: "success",
          data: wave(8),
        },
        { id: "e13", source: "classify", target: "assign", type: "success", data: wave(10) },
        { id: "e13.1", source: "classify", target: "ticket-done", type: "animated" },
        { id: "e14", source: "assign", target: "resolve", type: "running" },
        { id: "e15", source: "assign", target: "escalate", type: "failed" },
        { id: "e16", source: "resolve", target: "ticket-done", type: "animated" },
        // Merge
        { id: "e17", source: "order-done", target: "notify", type: "animated" },
        {
          id: "e18",
          source: "ticket-done",
          target: "notify",
          type: "animated",
        },
        { id: "e19", source: "notify", target: "audit-log", type: "animated" },
        { id: "e20", source: "audit-log", target: "final-end", type: "animated" },
        // Skip edges — intentionally cross several layers to stress edge routing.
        // With straight beziers these cut through the in-between nodes; ELK's
        // ORTHOGONAL/POLYLINE/SPLINES routing should bend around them.
        { id: "s1", source: "trigger", target: "route", type: "animated" },
        { id: "s2", source: "inventory", target: "order-done", type: "animated" },
        { id: "s3", source: "ticket-start", target: "notify", type: "animated" },
        { id: "s4", source: "auth", target: "audit-log", type: "animated" },
      ];
    })(),
  },
};
