import { z } from "zod";

const hierarchyNodeSchema: z.ZodType<{
  id: string;
  type: string;
  label: string;
  data: Record<string, unknown>;
  children?: unknown[];
}> = z.object({
  id: z.string(),
  type: z.string(),
  label: z.string(),
  data: z.record(z.unknown()),
  children: z.array(z.lazy(() => hierarchyNodeSchema)).optional(),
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
  position: z.object({ x: z.number(), y: z.number() }),
  data: z.record(z.unknown()),
});

const flowDataSchema = z.object({
  nodes: z.array(hierarchyNodeSchema),
  flatNodes: z.array(flowNodeSchema).optional(),
  edges: z.array(flowEdgeSchema).optional(),
  viewport: viewportSchema.optional(),
});

const flowMessagePayloadSchema = z.object({
  data: flowDataSchema,
  config: z
    .object({
      theme: z.string().optional(),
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
