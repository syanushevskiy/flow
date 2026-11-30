import { describe, expect, it } from "vitest";
import type { EdgeCondition } from "com.db.tws.xsight.flow.api";
import { conditionToText, conditionToTokens } from "../condition-to-text";

const wrap = (expression: EdgeCondition["expression"]): EdgeCondition => ({ expression });

describe("conditionToText", () => {
  it("reads a comparison as `field <phrase> value`, quoting text", () => {
    expect(conditionToText(wrap({ equals: ["approved", "status"] }))).toBe('status is "approved"');
    expect(conditionToText(wrap({ notEquals: ["x", "y"] }))).toBe('y is not "x"');
    expect(conditionToText(wrap({ greaterThan: [5, "n"] }))).toBe("n is greater than 5");
    expect(conditionToText(wrap({ greaterThanOrEquals: [100, "amount"] }))).toBe(
      "amount is at least 100",
    );
    expect(conditionToText(wrap({ lessThan: [0.8, "confidence"] }))).toBe(
      "confidence is less than 0.8",
    );
    expect(conditionToText(wrap({ lessThanOrEquals: [3, "priority"] }))).toBe(
      "priority is at most 3",
    );
  });

  it("renders booleans bare", () => {
    expect(conditionToText(wrap({ equals: [true, "vip"] }))).toBe("vip is true");
  });

  it("joins a group with its joiner word", () => {
    expect(
      conditionToText(
        wrap({ and: [{ equals: ["approved", "status"] }, { equals: ["admin", "role"] }] }),
      ),
    ).toBe('status is "approved" and role is "admin"');
    expect(conditionToText(wrap({ or: [{ equals: [1, "a"] }, { equals: [2, "b"] }] }))).toBe(
      "a is 1 or b is 2",
    );
  });

  it("parenthesises nested groups, with no space inside the parentheses", () => {
    expect(
      conditionToText(
        wrap({
          and: [
            { greaterThanOrEquals: [100, "amount"] },
            { or: [{ equals: ["gold", "tier"] }, { equals: [true, "vip"] }] },
          ],
        }),
      ),
    ).toBe('amount is at least 100 and (tier is "gold" or vip is true)');
  });

  it("renders an unknown operator key as nothing rather than throwing", () => {
    expect(
      conditionToText({ expression: { contains: ["a", "b"] } } as unknown as EdgeCondition),
    ).toBe("");
  });
});

describe("conditionToTokens", () => {
  it("types every piece so a UI can style them apart", () => {
    expect(
      conditionToTokens(
        wrap({ or: [{ equals: ["gold", "tier"] }, { and: [{ lessThan: [3, "n"] }] }] }),
      ),
    ).toEqual([
      { kind: "field", text: "tier" },
      { kind: "operator", text: "is" },
      { kind: "value", text: '"gold"' },
      { kind: "join", text: "or" },
      { kind: "open", text: "(" },
      { kind: "field", text: "n" },
      { kind: "operator", text: "is less than" },
      { kind: "value", text: "3" },
      { kind: "close", text: ")" },
    ]);
  });
});
