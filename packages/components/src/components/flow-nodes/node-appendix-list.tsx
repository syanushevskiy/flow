import { useMemo } from "react";
import type { AppendixEntry } from "./node-appendix.utils";
import { SQL_TOKEN_CLASSES, tokenizeSql } from "./tokenize-sql";
import { cn } from "../../lib/cn";

/**
 * Renders one SQL appendix value, memoising the tokenisation on the raw
 * string — so re-rendering the node (selection, drag, layout) doesn't
 * re-tokenise unchanged SQL.
 */
function SqlValue({ value }: { value: string }) {
  const tokens = useMemo(() => tokenizeSql(value), [value]);
  return (
    <dd
      data-appendix-type="sql"
      className="whitespace-pre-wrap break-words font-mono text-[11px] leading-snug"
    >
      {tokens.map((tok, j) => (
        <span key={j} data-token={tok.kind} className={SQL_TOKEN_CLASSES[tok.kind]}>
          {tok.text}
        </span>
      ))}
    </dd>
  );
}

export interface NodeAppendixListProps {
  entries: readonly AppendixEntry[];
  className?: string;
}

/**
 * Stacked rows of {label, value} for use inside a single {@link NodeAppendix}
 * container.
 *
 *  - `type: "text"` — inline value.
 *  - `type: "pre"`  — monospace block; whitespace and newlines preserved.
 *  - `type: "sql"`  — same monospace block as `pre`, plus SQL syntax
 *                    colouring via {@link tokenizeSql}.
 */
export function NodeAppendixList({ entries, className }: NodeAppendixListProps) {
  if (entries.length === 0) return null;
  return (
    <dl className={cn("flex w-full flex-col gap-1 px-1 py-0.5 text-xs", className)}>
      {entries.map((entry, i) => (
        <div key={`${entry.label}-${i}`} className="flex flex-col gap-0.5">
          <dt className="text-muted-foreground text-[10px] uppercase tracking-wide">
            {entry.label}
          </dt>
          {entry.type === "sql" ? (
            <SqlValue value={entry.value} />
          ) : entry.type === "pre" ? (
            <dd className="whitespace-pre-wrap break-words font-mono text-[11px] leading-snug">
              {entry.value}
            </dd>
          ) : (
            <dd className="text-foreground">{entry.value}</dd>
          )}
        </div>
      ))}
    </dl>
  );
}
