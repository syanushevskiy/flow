import "@testing-library/jest-dom/vitest";

if (typeof globalThis.ResizeObserver === "undefined") {
  globalThis.ResizeObserver = class ResizeObserver {
    observe() {}
    unobserve() {}
    disconnect() {}
  };
}

// jsdom does not implement scrollIntoView; cmdk (Command) and Radix Dialog
// call it on focus/keyboard navigation. No-op is safe for unit tests.
if (typeof Element !== "undefined" && !Element.prototype.scrollIntoView) {
  Element.prototype.scrollIntoView = function () {};
}

// jsdom does not implement DOMMatrixReadOnly / DOMMatrix; @xyflow/system uses
// them when measuring node internals (useUpdateNodeInternals). An identity-ish
// stub is enough for tests that don't actually verify matrix maths.
if (typeof globalThis.DOMMatrixReadOnly === "undefined") {
  class DOMMatrixReadOnlyStub {
    m11 = 1;
    m12 = 0;
    m21 = 0;
    m22 = 1;
    m41 = 0;
    m42 = 0;
    a = 1;
    b = 0;
    c = 0;
    d = 1;
    e = 0;
    f = 0;
  }
  (globalThis as unknown as { DOMMatrixReadOnly: typeof DOMMatrixReadOnlyStub }).DOMMatrixReadOnly =
    DOMMatrixReadOnlyStub;
  (globalThis as unknown as { DOMMatrix: typeof DOMMatrixReadOnlyStub }).DOMMatrix =
    DOMMatrixReadOnlyStub;
}
