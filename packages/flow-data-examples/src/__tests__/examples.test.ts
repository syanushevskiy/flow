import { describe, expect, it } from "vitest";
import { flowDocumentSchema } from "com.db.tws.xsight.flow.schema";
import { allExamples } from "../index";

/**
 * Cross-example schema-validation guard. Ensures every shipped fixture
 * stays a valid {@link flowDocumentSchema} as the schema evolves. Lives
 * here (not in `api`) so `api` retains zero workspace deps beyond core.
 */
describe("flow-data-examples", () => {
  it.each(allExamples.map((e) => [e.name, e] as const))(
    "%s validates as a FlowDocument",
    (_name, example) => {
      const result = flowDocumentSchema.safeParse({
        data: example.data,
        config: example.config,
      });
      if (!result.success) {
        // Surface zod issues for fast diagnosis when an example regresses.
        throw new Error(`${_name} failed schema: ${JSON.stringify(result.error.issues, null, 2)}`);
      }
      expect(result.success).toBe(true);
    },
  );
});
