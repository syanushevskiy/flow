import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { executionStateSchema, flowDocumentSchema } from "../flow-document.schema";
import type { ZodType } from "zod";

/**
 * Cross-language contract sentinel — TypeScript side.
 *
 * Loads the same golden fixtures asserted by the Kotlin
 * `GoldenFixtureTest` and validates them against the canonical
 * schemas. If the Kotlin bindings drift away from a schema (or a
 * schema tightens past what the Kotlin code emits), exactly one of
 * the two language sides fails and points the finger at the
 * offending side.
 */
const FIXTURES = resolve(__dirname, "../../../api/kotlin/test-fixtures");

function parseGolden(file: string, schema: ZodType): void {
  const body = JSON.parse(readFileSync(resolve(FIXTURES, file), "utf-8"));
  const result = schema.safeParse(body);
  if (!result.success) {
    throw new Error(`${file} failed schema: ${JSON.stringify(result.error.issues, null, 2)}`);
  }
  expect(result.success).toBe(true);
}

describe("kotlin golden fixtures", () => {
  it("flow-document.golden.json matches the canonical FlowDocument schema", () => {
    parseGolden("flow-document.golden.json", flowDocumentSchema);
  });

  it("execution-state.golden.json matches the canonical ExecutionState schema", () => {
    parseGolden("execution-state.golden.json", executionStateSchema);
  });
});
