import { z } from "zod";
import { RING_TYPES } from "com.db.tws.xsight.flow.core";
import type { ExecutionState, FlowDocument, FlowNode } from "com.db.tws.xsight.flow.api";

/**
 * Canonical zod schema for a Flow Document — the wire shape used by both
 * the host→iframe `FLOW_DATA` postMessage protocol and the HTTP fetcher.
 *
 * Lives in `api` because it is the contract every consumer (editor,
 * flow-fetch, integrators) must agree on. Editor's `flowMessageSchema`
 * composes from it; the HTTP fetcher parses against it directly.
 *
 * `flowNodeSchema` is annotated as `z.ZodType<FlowNode>` so
 * `flowDocumentSchema.parse(...)` returns `FlowDocument` directly — no
 * `as FlowDocument` cast at the boundary.
 */

const flowNodeActionSchema = z.object({
  actionId: z.string(),
  label: z.string(),
  icon: z.string().optional(),
});

/**
 * `form` is an rjsf definition (`schema` + optional `uiSchema`). Validated
 * loosely as plain objects — the JSON Schema / uiSchema internals are the
 * rjsf contract, not ours to re-validate at the boundary.
 */
const nodeFormSchema = z.object({
  schema: z.record(z.unknown()),
  uiSchema: z.record(z.unknown()).optional(),
});

/**
 * Authored declaration of which execution-context values a node's preview
 * renders (the declaration gate). `key` must be non-empty — an empty key
 * can never match a `ContextRow.values` entry, so it is authoring garbage
 * worth rejecting at the boundary.
 */
const contextDisplayColumnSchema = z.object({
  key: z.string().min(1),
  label: z.string().optional(),
  pick: z.enum(["first", "all"]).optional(),
});

const contextDisplaySchema = z.object({
  columns: z.array(contextDisplayColumnSchema),
});

const flowNodeSchema: z.ZodType<FlowNode> = z.object({
  id: z.string(),
  type: z.string(),
  title: z.string(),
  status: z.string().optional(),
  subTitle: z.string().optional(),
  description: z.string().optional(),
  subflowId: z.string().optional(),
  form: nodeFormSchema.optional(),
  contextDisplay: contextDisplaySchema.optional(),
  actions: z.array(flowNodeActionSchema).optional(),
});

const flowEdgeSchema = z.object({
  id: z.string(),
  source: z.string(),
  target: z.string(),
  type: z.string().optional(),
  label: z.string().optional(),
  data: z.record(z.unknown()).optional(),
});

const viewportSchema = z.object({
  x: z.number(),
  y: z.number(),
  zoom: z.number(),
});

const flowModeSchema = z.enum(["read", "edit", "submit"]);

/**
 * A flow is a flat graph — `nodes` plus the `edges` between them. Both are
 * required (a single-node flow passes `edges: []`); positions are derived
 * by the editor, never supplied here. `viewport`/`mode` are optional.
 */
export const flowDataSchema = z.object({
  nodes: z.array(flowNodeSchema),
  edges: z.array(flowEdgeSchema),
  viewport: viewportSchema.optional(),
  mode: flowModeSchema.optional(),
});

const flowConfigSchema = z
  .object({
    theme: z.string().optional(),
    darkMode: z.boolean().optional(),
    ringType: z.enum(RING_TYPES).optional(),
    direction: z.enum(["horizontal", "vertical"]).optional(),
    edgeRouting: z.enum(["ORTHOGONAL", "POLYLINE", "SPLINES"]).optional(),
    cometAnimation: z.boolean().optional(),
    // Any finite number is accepted on the wire; the editor clamps it to
    // the `WAVE_SIZE` range rather than rejecting the whole document.
    waveSize: z.number().finite().optional(),
    readOnly: z.boolean().optional(),
    toolbar: z.record(z.unknown()).optional(),
  })
  .optional();

const flowParentRefSchema = z.object({
  name: z.string(),
  flowId: z.string(),
});

/**
 * Execution overlay schemas. The schema validates *shape* only (types);
 * semantic repair — negative counts, unknown node/edge ids, preview
 * caps — is `sanitizeExecutionState`'s job in `core`, which drops and
 * warns instead of rejecting a whole live snapshot over one bad entry.
 */
const nodeStatusCountSchema = z.object({
  status: z.string(),
  count: z.number(),
});

const contextRowSchema = z.object({
  contextId: z.string(),
  label: z.string().optional(),
  status: z.string().optional(),
  values: z.record(z.string()).optional(),
});

const nodeExecutionSchema = z.object({
  status: z.string().optional(),
  counts: z.array(nodeStatusCountSchema).optional(),
  preview: z.array(contextRowSchema).optional(),
});

const executionFocusSchema = z.object({
  contextId: z.string(),
  label: z.string(),
  traversedEdgeIds: z.array(z.string()),
});

/**
 * Schema for {@link ExecutionState} — the `EXECUTION_STATE` message
 * payload and the `FlowDocument.execution` passenger. Exported on its
 * own because the standalone message validates against it directly.
 */
export const executionStateSchema: z.ZodType<ExecutionState> = z.object({
  revision: z.string(),
  nodes: z.record(nodeExecutionSchema),
  focus: executionFocusSchema.optional(),
});

/**
 * Schema for {@link FlowDocument} — `{ data, config?, parent?, revision?,
 * execution? }`. `parent` is document-level navigation metadata (subflow →
 * parent reference), not a UI preference, so it lives at the top level
 * alongside `data` and `config`. `revision` identifies the document version
 * that standalone `EXECUTION_STATE` snapshots must echo; `execution` is the
 * atomic first-paint passenger.
 */
export const flowDocumentSchema: z.ZodType<FlowDocument> = z.object({
  data: flowDataSchema,
  config: flowConfigSchema,
  parent: flowParentRefSchema.optional(),
  revision: z.string().optional(),
  execution: executionStateSchema.optional(),
});
