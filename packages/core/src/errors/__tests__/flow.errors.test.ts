import { describe, expect, it } from "vitest";
import { FlowValidationError, FlowTransformationError } from "../flow.errors";

describe("FlowValidationError", () => {
  it("constructs with a message", () => {
    const e = new FlowValidationError("bad input");
    expect(e.message).toBe("bad input");
  });

  it("has the expected name", () => {
    const e = new FlowValidationError("bad input");
    expect(e.name).toBe("FlowValidationError");
  });

  it("is an instance of Error", () => {
    const e = new FlowValidationError("bad input");
    expect(e).toBeInstanceOf(Error);
    expect(e).toBeInstanceOf(FlowValidationError);
  });
});

describe("FlowTransformationError", () => {
  it("constructs with a message", () => {
    const e = new FlowTransformationError("oops");
    expect(e.message).toBe("oops");
  });

  it("has the expected name", () => {
    const e = new FlowTransformationError("oops");
    expect(e.name).toBe("FlowTransformationError");
  });

  it("is an instance of Error and not of FlowValidationError", () => {
    const e = new FlowTransformationError("oops");
    expect(e).toBeInstanceOf(Error);
    expect(e).toBeInstanceOf(FlowTransformationError);
    expect(e).not.toBeInstanceOf(FlowValidationError);
  });
});
