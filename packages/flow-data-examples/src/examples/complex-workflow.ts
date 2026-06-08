import type { EdgeCondition } from "com.db.tws.xsight.flow.api";
import type { FlowDataExample } from "../types";

// Progress wave parameters (ringWaveOffset / waveOffset etc.) are NOT
// authored in this file. The editor derives them at runtime via
// `deriveProgressWave` in `core` — find every node whose `status` is
// `"running"`, trace backward to its source, mark the ancestors as
// "completed" and assign comet timing per slot. The two anchors here
// are `inventory` (Branch A) and `resolve` (Branch B's subflow node);
// each gets its own animated path from `trigger` through the routing
// nodes that precede it.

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
        },
      },
      {
        id: "inventory",
        type: "running",
        title: "Check Inventory",
        // `status` is what `deriveProgressWave` looks at — it seeds the
        // backward path that lights up trigger → validate → auth →
        // route → order-start → inventory as "completed".
        status: "running",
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
        },
      },
      {
        id: "classify",
        type: "success",
        title: "Classify Issue",
        data: {
          id: { label: "Action ID", value: "classify", type: "text" },
          model: { label: "Model", value: "support-classifier-v3", type: "text" },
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
    edges: [
      // Entry path — edges and ring-bearing nodes form the comet path
      // back from each running anchor. Timing is derived by
      // `deriveProgressWave` from the graph structure, not authored.
      { id: "e1", source: "trigger", target: "validate", type: "success" },
      { id: "e2", source: "validate", target: "auth", type: "success" },
      { id: "e3", source: "auth", target: "auth-fail", type: "failed" },
      // Edges carry a structured `data.condition` AST (the `condition.json`
      // shape: single-key operator objects). The editor compiles it to a CEL
      // string and shows it as a read-only "Condition" field in the Properties
      // panel; the server evaluates the same AST to pick the branch.
      {
        id: "e4",
        source: "auth",
        target: "route",
        type: "success",
        label: "Authorized",
        // CEL: status == "approved" && role == "admin"
        data: {
          condition: {
            expression: {
              and: [{ equals: ["approved", "status"] }, { equals: ["admin", "role"] }],
            },
          } satisfies EdgeCondition,
        },
      },
      // Branch A — ends at running `inventory`.
      {
        id: "e5",
        source: "route",
        target: "order-start",
        type: "success",
        label: "Order",
        // CEL: type == "order"
        data: {
          condition: {
            expression: { equals: ["order", "type"] },
          } satisfies EdgeCondition,
        },
      },
      { id: "e7", source: "order-start", target: "inventory", type: "success" },
      { id: "e8", source: "inventory", target: "payment", type: "animated" },
      { id: "e9", source: "payment", target: "payment-fail", type: "failed" },
      {
        id: "e10",
        source: "payment",
        target: "ship",
        type: "animated",
        label: "Paid",
        // CEL: amount >= 100  — plus a plain `retries` data field, to show a
        // structured condition and free-form data coexisting.
        data: {
          condition: {
            expression: { greaterThanOrEquals: [100, "amount"] },
          } satisfies EdgeCondition,
          retries: 2,
        },
      },
      { id: "e11", source: "ship", target: "order-done", type: "animated" },
      // Branch B — ends at running subflow `resolve`.
      { id: "e6", source: "route", target: "ticket-start", type: "success" },
      { id: "e12", source: "ticket-start", target: "classify", type: "success" },
      {
        id: "e13",
        source: "classify",
        target: "assign",
        type: "success",
        label: "Needs agent",
        // CEL: confidence < 0.8
        data: {
          condition: {
            expression: { lessThan: [0.8, "confidence"] },
          } satisfies EdgeCondition,
        },
      },
      { id: "e13.1", source: "classify", target: "ticket-done", type: "animated" },
      {
        id: "e14",
        source: "assign",
        target: "resolve",
        type: "running",
        label: "Assigned",
        // CEL: priority >= 1 && priority <= 3
        data: {
          condition: {
            expression: {
              and: [
                { greaterThanOrEquals: [1, "priority"] },
                { lessThanOrEquals: [3, "priority"] },
              ],
            },
          } satisfies EdgeCondition,
        },
      },
      { id: "e15", source: "assign", target: "escalate", type: "failed" },
      { id: "e16", source: "resolve", target: "ticket-done", type: "animated" },
      // Merge
      { id: "e17", source: "order-done", target: "notify", type: "animated" },
      { id: "e18", source: "ticket-done", target: "notify", type: "animated" },
      { id: "e19", source: "notify", target: "audit-log", type: "animated" },
      { id: "e20", source: "audit-log", target: "final-end", type: "animated" },
      // Skip edges — intentionally cross several layers to stress edge
      // routing. With straight beziers these cut through the in-between
      // nodes; ELK's ORTHOGONAL / POLYLINE / SPLINES should bend around.
      { id: "s1", source: "trigger", target: "route", type: "animated" },
      { id: "s2", source: "inventory", target: "order-done", type: "animated" },
      { id: "s3", source: "ticket-start", target: "notify", type: "animated" },
      { id: "s4", source: "auth", target: "audit-log", type: "animated" },
    ],
  },
};
