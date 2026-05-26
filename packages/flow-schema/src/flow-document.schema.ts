import { z } from "zod";
import { RING_TYPES } from "com.db.tws.xsight.flow.core";
import type { FlowDocument, HierarchyNode } from "com.db.tws.xsight.flow.api";

/**
 * Canonical zod schema for a Flow Document — the wire shape used by both
 * the host→iframe `FLOW_DATA` postMessage protocol and the HTTP fetcher.
 *
 * Lives in `api` because it is the contract every consumer (editor,
 * flow-fetch, integrators) must agree on. Editor's `flowMessageSchema`
 * composes from it; the HTTP fetcher parses against it directly.
 *
 * The recursive `hierarchyNodeSchema` is annotated as
 * `z.ZodType<HierarchyNode>` so `flowDocumentSchema.parse(...)` returns
 * `FlowDocument` directly — no `as FlowDocument` cast at the boundary.
 */

const flowNodeActionSchema = z.object({
  actionId: z.string(),
  label: z.string(),
  icon: z.string().optional(),
});

const hierarchyNodeSchema: z.ZodType<HierarchyNode> = z.object({
  id: z.string(),
  type: z.string(),
  title: z.string(),
  status: z.string().optional(),
  subTitle: z.string().optional(),
  description: z.string().optional(),
  data: z.record(z.unknown()),
  children: z.array(z.lazy(() => hierarchyNodeSchema)).optional(),
  actions: z.array(flowNodeActionSchema).optional(),
});

const flowEdgeSchema = z.object({
  id: z.string(),
  source: z.string(),
  target: z.string(),
  type: z.string().optional(),
  data: z.record(z.unknown()).optional(),
});

const viewportSchema = z.object({
  x: z.number(),
  y: z.number(),
  zoom: z.number(),
});

const fixedLayoutNodeSchema = z.object({
  id: z.string(),
  type: z.string(),
  title: z.string(),
  status: z.string().optional(),
  subTitle: z.string().optional(),
  description: z.string().optional(),
  position: z.object({ x: z.number(), y: z.number() }),
  data: z.record(z.unknown()),
  actions: z.array(flowNodeActionSchema).optional(),
});

const flowModeSchema = z.enum(["read", "edit", "submit"]);

const hierarchyFlowDataSchema = z.object({
  kind: z.literal("hierarchy"),
  nodes: z.array(hierarchyNodeSchema),
  edges: z.array(flowEdgeSchema).optional(),
  viewport: viewportSchema.optional(),
  mode: flowModeSchema.optional(),
});

const layoutFlowDataSchema = z.object({
  kind: z.literal("layout"),
  nodes: z.array(fixedLayoutNodeSchema),
  edges: z.array(flowEdgeSchema).optional(),
  viewport: viewportSchema.optional(),
  mode: flowModeSchema.optional(),
});

export const flowDataSchema = z.discriminatedUnion("kind", [
  hierarchyFlowDataSchema,
  layoutFlowDataSchema,
]);

const flowConfigSchema = z
  .object({
    theme: z.string().optional(),
    darkMode: z.boolean().optional(),
    ringType: z.enum(RING_TYPES).optional(),
    direction: z.enum(["horizontal", "vertical"]).optional(),
    edgeRouting: z.enum(["ORTHOGONAL", "POLYLINE", "SPLINES"]).optional(),
    cometAnimation: z.boolean().optional(),
    readOnly: z.boolean().optional(),
    toolbar: z.record(z.unknown()).optional(),
  })
  .optional();

const flowParentRefSchema = z.object({
  name: z.string(),
  flowId: z.string(),
});

/**
 * Schema for {@link FlowDocument} — `{ data, config?, parent? }`.
 * `parent` is document-level navigation metadata (subflow → parent
 * reference), not a UI preference, so it lives at the top level
 * alongside `data` and `config`.
 */
export const flowDocumentSchema: z.ZodType<FlowDocument> = z.object({
  data: flowDataSchema,
  config: flowConfigSchema,
  parent: flowParentRefSchema.optional(),
});
