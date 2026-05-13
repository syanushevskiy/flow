import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import { NodeAppendixList } from "../node-appendix-list";
import type { AppendixEntry } from "../node-appendix.utils";

describe("NodeAppendixList", () => {
  it("renders nothing when entries is empty", () => {
    const { container } = render(<NodeAppendixList entries={[]} />);
    expect(container.firstChild).toBeNull();
  });

  it("renders one labelled row per entry", () => {
    const entries: AppendixEntry[] = [
      { label: "SQL", value: "SELECT 1", type: "pre" },
      { label: "ID", value: "validation", type: "text" },
    ];
    render(<NodeAppendixList entries={entries} />);
    expect(screen.getByText("SQL")).toBeInTheDocument();
    expect(screen.getByText("SELECT 1")).toBeInTheDocument();
    expect(screen.getByText("ID")).toBeInTheDocument();
    expect(screen.getByText("validation")).toBeInTheDocument();
  });

  it("type='pre' preserves whitespace via whitespace-pre-wrap + font-mono", () => {
    const value = 'Select * from\nUsers\nWHERE user = "Vlad"';
    const { container } = render(
      <NodeAppendixList entries={[{ label: "SQL", value, type: "pre" }]} />,
    );
    const dd = container.querySelector("dd");
    expect(dd?.className).toContain("whitespace-pre-wrap");
    expect(dd?.className).toContain("font-mono");
    // Newlines are preserved in textContent.
    expect(dd?.textContent).toBe(value);
  });

  it("type='text' renders inline (no pre/mono classes)", () => {
    const { container } = render(
      <NodeAppendixList entries={[{ label: "ID", value: "x", type: "text" }]} />,
    );
    const dd = container.querySelector("dd");
    expect(dd?.className).not.toContain("whitespace-pre-wrap");
    expect(dd?.className).not.toContain("font-mono");
  });

  it("uses dt/dd semantic markup", () => {
    const { container } = render(
      <NodeAppendixList entries={[{ label: "A", value: "1", type: "text" }]} />,
    );
    expect(container.querySelector("dl")).toBeInTheDocument();
    expect(container.querySelector("dt")).toBeInTheDocument();
    expect(container.querySelector("dd")).toBeInTheDocument();
  });

  describe("type='sql' (syntax-highlighted)", () => {
    it("renders inside a dd marked with data-appendix-type='sql'", () => {
      const { container } = render(
        <NodeAppendixList entries={[{ label: "Q", value: "SELECT 1", type: "sql" }]} />,
      );
      const dd = container.querySelector('dd[data-appendix-type="sql"]');
      expect(dd).toBeInTheDocument();
      expect(dd?.className).toContain("whitespace-pre-wrap");
      expect(dd?.className).toContain("font-mono");
    });

    it("emits a keyword token for SELECT (data-token='keyword')", () => {
      const { container } = render(
        <NodeAppendixList entries={[{ label: "Q", value: "SELECT 1", type: "sql" }]} />,
      );
      const keywordSpans = container.querySelectorAll('[data-token="keyword"]');
      const keywordTexts = Array.from(keywordSpans).map((s) => s.textContent);
      expect(keywordTexts).toContain("SELECT");
    });

    it("colours strings via data-token='string'", () => {
      const { container } = render(
        <NodeAppendixList entries={[{ label: "Q", value: "WHERE name = 'Vlad'", type: "sql" }]} />,
      );
      const stringSpan = container.querySelector('[data-token="string"]');
      expect(stringSpan?.textContent).toBe("'Vlad'");
    });

    it("colours line comments via data-token='comment'", () => {
      const { container } = render(
        <NodeAppendixList
          entries={[{ label: "Q", value: "SELECT 1 -- demo\nFROM t", type: "sql" }]}
        />,
      );
      const commentSpan = container.querySelector('[data-token="comment"]');
      expect(commentSpan?.textContent).toBe("-- demo");
    });

    it("preserves newlines in the SQL block", () => {
      const value = "SELECT 1\nFROM t";
      const { container } = render(
        <NodeAppendixList entries={[{ label: "Q", value, type: "sql" }]} />,
      );
      const dd = container.querySelector('dd[data-appendix-type="sql"]');
      expect(dd?.textContent).toBe(value);
    });
  });
});
