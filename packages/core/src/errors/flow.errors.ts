export class FlowValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "FlowValidationError";
  }
}

export class FlowTransformationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "FlowTransformationError";
  }
}
