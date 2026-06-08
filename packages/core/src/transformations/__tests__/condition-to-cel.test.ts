import { describe, expect, it } from "vitest";
import type { EdgeCondition } from "com.db.tws.xsight.flow.api";
import { conditionToCel } from "../condition-to-cel";

const wrap = (expression: EdgeCondition["expression"]): EdgeCondition => ({ expression });

describe("conditionToCel", () => {
  it("renders a comparison as `field <op> value`, quoting string values", () => {
    // condition.json comparand order is [value, field]
    expect(conditionToCel(wrap({ equals: ["approved", "status"] }))).toBe('status == "approved"');
    expect(conditionToCel(wrap({ notEquals: ["x", "y"] }))).toBe('y != "x"');
    expect(conditionToCel(wrap({ greaterThanOrEquals: [100, "amount"] }))).toBe("amount >= 100");
    expect(conditionToCel(wrap({ greaterThan: [5, "n"] }))).toBe("n > 5");
    expect(conditionToCel(wrap({ lessThan: [0.8, "confidence"] }))).toBe("confidence < 0.8");
    expect(conditionToCel(wrap({ lessThanOrEquals: [3, "priority"] }))).toBe("priority <= 3");
  });

  it("joins an `and` group with &&", () => {
    expect(
      conditionToCel(
        wrap({ and: [{ equals: ["approved", "status"] }, { equals: ["admin", "role"] }] }),
      ),
    ).toBe('status == "approved" && role == "admin"');
  });

  it("joins an `or` group with ||", () => {
    expect(conditionToCel(wrap({ or: [{ equals: [1, "a"] }, { equals: [2, "b"] }] }))).toBe(
      "a == 1 || b == 2",
    );
  });

  it("parenthesises nested groups so precedence is explicit (the condition.json example)", () => {
    const condition = wrap({
      or: [
        {
          and: [
            { equals: ["LRG", "LRGMessageType"] },
            { equals: ["OPCUAT", "UAT Receiver"] },
            { equals: ["SFTP", "Delivery Channel"] },
          ],
        },
        { equals: ["P002", "Poo2 Message Type"] },
      ],
    });
    expect(conditionToCel(condition)).toBe(
      '(LRGMessageType == "LRG" && UAT Receiver == "OPCUAT" && Delivery Channel == "SFTP") || Poo2 Message Type == "P002"',
    );
  });

  it("renders field names with spaces as-is (display form)", () => {
    expect(conditionToCel(wrap({ equals: ["P002", "Poo2 Message Type"] }))).toBe(
      'Poo2 Message Type == "P002"',
    );
  });
});
