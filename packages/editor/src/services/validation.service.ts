import { z } from "zod";
import { executionStateSchema, flowDocumentSchema } from "com.db.tws.xsight.flow.schema";

/**
 * Schema for host→iframe postMessages, demultiplexed on `type`:
 *
 *  - `FLOW_DATA` — a full {@link flowDocumentSchema} document push
 *    (re-runs layout).
 *  - `EXECUTION_STATE` — an {@link executionStateSchema} overlay snapshot
 *    (pure paint; never touches layout).
 *
 * Both compose from the canonical schemas in `flow-schema` so each wire
 * shape has exactly one source of truth across HTTP fetcher and
 * postMessage transport.
 */
export const flowMessageSchema = z.discriminatedUnion("type", [
  z.object({ type: z.literal("FLOW_DATA"), payload: flowDocumentSchema }),
  z.object({ type: z.literal("EXECUTION_STATE"), payload: executionStateSchema }),
]);

export type ValidatedFlowMessage = z.infer<typeof flowMessageSchema>;
