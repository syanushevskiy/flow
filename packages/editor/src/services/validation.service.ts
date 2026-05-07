import { z } from "zod";
import { flowDocumentSchema } from "com.db.tws.xsight.flow.schema";

/**
 * Schema for the host→iframe `FLOW_DATA` postMessage. Composes from
 * {@link flowDocumentSchema} (the canonical wire shape) so the document
 * contract has exactly one source of truth across HTTP fetcher and
 * postMessage transport.
 */
export const flowMessageSchema = z.object({
  type: z.literal("FLOW_DATA"),
  payload: flowDocumentSchema,
});

export type ValidatedFlowMessage = z.infer<typeof flowMessageSchema>;
