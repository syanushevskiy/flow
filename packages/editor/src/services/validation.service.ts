import { z } from "zod";
import { RING_TYPES } from "com.db.tws.xsight.flow.core";

const flowNodeActionSchema = z.object({
  actionId: z.string(),
  label: z.string(),
  icon: z.string().optional(),
});

const hierarchyNodeSchema: z.ZodType<{
  id: string;
  type: string;
  title: string;
  status?: string;
  subTitle?: string;
  description?: string;
  data: Record<string, unknown>;
  children?: unknown[];
  actions?: { actionId: string; label: string; icon?: string }[];
}> = z.object({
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

const flowNodeSchema = z.object({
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
  nodes: z.array(flowNodeSchema),
  edges: z.array(flowEdgeSchema).optional(),
  viewport: viewportSchema.optional(),
  mode: flowModeSchema.optional(),
});

const flowDataSchema = z.discriminatedUnion("kind", [
  hierarchyFlowDataSchema,
  layoutFlowDataSchema,
]);

const flowMessagePayloadSchema = z.object({
  data: flowDataSchema,
  config: z
    .object({
      theme: z.string().optional(),
      darkMode: z.boolean().optional(),
      ringType: z.enum(RING_TYPES).optional(),
      readOnly: z.boolean().optional(),
      toolbar: z.record(z.unknown()).optional(),
    })
    .optional(),
});

export const flowMessageSchema = z.object({
  type: z.literal("FLOW_DATA"),
  payload: flowMessagePayloadSchema,
});

export type ValidatedFlowMessage = z.infer<typeof flowMessageSchema>;
