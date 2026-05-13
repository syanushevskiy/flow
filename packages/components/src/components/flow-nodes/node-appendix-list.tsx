import type { AppendixEntry } from "./node-appendix.utils";
import { cn } from "../../lib/cn";

export interface NodeAppendixListProps {
  entries: readonly AppendixEntry[];
  className?: string;
}

/**
 * Stacked rows of {label, value} for use inside a single {@link NodeAppendix}
 * container. `type: "pre"` rows preserve whitespace and render in a monospace
 * block; `type: "text"` rows render inline.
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
          {entry.type === "pre" ? (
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
