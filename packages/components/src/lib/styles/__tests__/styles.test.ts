import { describe, expect, it } from "vitest";
import { surfaceVariants, statusVariants } from "../surfaces";
import { focusRingVariants, disabledVariants } from "../interactive";
import { stackVariants, sectionVariants } from "../layout";
import { headingVariants, textVariants } from "../typography";

describe("surfaces", () => {
  it("surfaceVariants returns a class string for every elevation", () => {
    for (const elevation of ["flat", "low", "medium", "high"] as const) {
      expect(typeof surfaceVariants({ elevation })).toBe("string");
    }
  });

  it("surfaceVariants returns a class string for every padding", () => {
    for (const padding of ["none", "sm", "md", "lg"] as const) {
      expect(typeof surfaceVariants({ padding })).toBe("string");
    }
  });

  it("statusVariants returns a class string for every variant", () => {
    for (const variant of ["success", "warning", "error", "info"] as const) {
      expect(typeof statusVariants({ variant })).toBe("string");
    }
  });
});

describe("interactive", () => {
  it("focusRingVariants returns a class string for each offset", () => {
    for (const offset of ["none", "sm", "md"] as const) {
      expect(typeof focusRingVariants({ offset })).toBe("string");
    }
  });

  it("disabledVariants returns a class for enabled and disabled states", () => {
    expect(typeof disabledVariants({ disabled: true })).toBe("string");
    expect(typeof disabledVariants({ disabled: false })).toBe("string");
  });
});

describe("layout", () => {
  it("sectionVariants returns a class string for every padding", () => {
    for (const padding of ["none", "sm", "md", "lg"] as const) {
      expect(typeof sectionVariants({ padding })).toBe("string");
    }
  });

  it("stackVariants covers directions, aligns, justify, gap", () => {
    for (const direction of ["row", "col"] as const) {
      for (const align of ["start", "center", "end", "stretch"] as const) {
        for (const justify of ["start", "center", "end", "between"] as const) {
          for (const gap of ["none", "xs", "sm", "md", "lg", "xl"] as const) {
            expect(typeof stackVariants({ direction, align, justify, gap })).toBe("string");
          }
        }
      }
    }
  });
});

describe("typography", () => {
  it("headingVariants handles all levels", () => {
    for (const level of ["h1", "h2", "h3", "h4"] as const) {
      expect(typeof headingVariants({ level })).toBe("string");
    }
  });

  it("textVariants handles all sizes with and without muted", () => {
    for (const size of ["sm", "base", "lg"] as const) {
      expect(typeof textVariants({ size })).toBe("string");
      expect(typeof textVariants({ size, muted: true })).toBe("string");
    }
  });
});
