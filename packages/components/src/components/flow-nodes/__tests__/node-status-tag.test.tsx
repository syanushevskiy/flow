import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import { NodeStatusTag, statusTagVariants } from "../node-status-tag";

describe("NodeStatusTag", () => {
  it.each([
    ["success", "Completed"],
    ["failed", "Failed"],
    ["running", "Attempted"],
  ] as const)("renders default label for %s", (status, expected) => {
    render(<NodeStatusTag status={status} />);
    expect(screen.getByText(expected)).toBeInTheDocument();
  });

  it("renders a custom label when provided", () => {
    render(<NodeStatusTag status="success" label="Done!" />);
    expect(screen.getByText("Done!")).toBeInTheDocument();
    expect(screen.queryByText("Completed")).not.toBeInTheDocument();
  });

  it("merges custom className onto the root", () => {
    const { container } = render(<NodeStatusTag status="success" className="custom-tag" />);
    expect(container.firstElementChild?.className).toContain("custom-tag");
  });

  it("statusTagVariants returns a class string for each status", () => {
    for (const status of ["success", "running", "failed"] as const) {
      expect(typeof statusTagVariants({ status })).toBe("string");
    }
  });
});
