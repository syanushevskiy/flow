import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { flowDocumentSchema } from "../flow-document.schema";

/**
 * Cross-language contract sentinel — TypeScript side.
 *
 * Loads the same golden fixture asserted by the Kotlin
 * `GoldenFixtureTest` and validates it against the canonical
 * `flowDocumentSchema`. If the Kotlin bindings drift away from the
 * schema (or the schema tightens past what the Kotlin code emits),
 * exactly one of the two tests fails and points the finger at the
 * offending side.
 */
const GOLDEN = resolve(__dirname, "../../../api/kotlin/test-fixtures/flow-document.golden.json");

describe("kotlin golden fixture", () => {
  it("matches the canonical FlowDocument schema", () => {
    const body = JSON.parse(readFileSync(GOLDEN, "utf-8"));
    const result = flowDocumentSchema.safeParse(body);
    if (!result.success) {
      throw new Error(
        `kotlin golden failed schema: ${JSON.stringify(result.error.issues, null, 2)}`,
      );
    }
    expect(result.success).toBe(true);
  });
});
