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

const flowMessagePayloadSchema = z.object({
  nodes: z.array(hierarchyNodeSchema),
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
