/** A single labelled row inside a {@link NodeAppendix}. */
export interface AppendixEntry {
  /** Displayed before the value as the row key. */
  label: string;
  /** Free-form text. With `type: "pre"`, newlines (`\n`) are preserved. */
  value: string;
  /**
   * Rendering hint:
   *  - `"text"` — inline, single line.
   *  - `"pre"` — monospace block; whitespace and newlines preserved.
   */
  type: "text" | "pre";
}

const APPENDIX_TYPES = new Set(["text", "pre"]);

/**
 * Type-guard: does this value look like a structured appendix entry?
 * Used to detect appendix rows inside a node's `data` object without
 * tangling with the rest of the data shape.
 */
export function isAppendixEntry(value: unknown): value is AppendixEntry {
  if (!value || typeof value !== "object") return false;
  const v = value as { label?: unknown; value?: unknown; type?: unknown };
  return (
    typeof v.label === "string" &&
    typeof v.value === "string" &&
    typeof v.type === "string" &&
    APPENDIX_TYPES.has(v.type)
  );
}

/**
 * Walks `data` (typically `node.data`) and returns every value that matches
 * the {@link AppendixEntry} shape, in declaration order. Non-matching keys
 * are ignored — `data` can mix appendix rows with arbitrary other fields.
 */
export function extractAppendixEntries(data: unknown): AppendixEntry[] {
  if (!data || typeof data !== "object") return [];
  return Object.values(data as Record<string, unknown>).filter(isAppendixEntry);
}
