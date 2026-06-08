import type { FixedLayoutNode, FlowEdge } from "com.db.tws.xsight.flow.api";
import { Button, Input, Label, cn, stackVariants } from "com.db.tws.xsight.flow.components";
import {
  usePropertiesForm,
  type PropertyEntry,
  type UsePropertiesFormReturn,
} from "../hooks/use-properties-form";
import { useEdgePropertiesForm } from "../hooks/use-edge-properties-form";

const TYPE_BADGE_CLASS =
  "text-[10px] uppercase tracking-wide text-muted-foreground bg-muted px-1.5 py-0.5 rounded";

const TEXTAREA_BASE_CLASS =
  "flex w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50";

const SELECT_CLASS =
  "h-10 rounded-md border border-input bg-background px-2 text-sm disabled:cursor-not-allowed disabled:opacity-50";

interface PropertyRowProps {
  entry: PropertyEntry;
  readOnly: boolean;
  onValueChange: (next: string) => void;
}

/**
 * One label/type/value row — shared by edit and display modes. Pure
 * presentation: receives the entry + `readOnly` and forwards value changes
 * via the callback. The label + type badge sit in a fixed-width LEFT column
 * with the input on the right, so each row is a single line (more vertical
 * room than a stacked label-over-input layout).
 */
function PropertyRow({ entry, readOnly: formReadOnly, onValueChange }: PropertyRowProps) {
  // A row can opt into read-only even in an editable form (e.g. a derived
  // value like the CEL `Condition` field that mirrors a structured AST).
  const readOnly = formReadOnly || entry.readOnly === true;
  return (
    <div
      className="flex items-start gap-3 rounded-md border p-2"
      data-testid="property-row"
      data-source={entry.source}
    >
      <div className="flex w-36 shrink-0 flex-col gap-1 pt-2">
        <Label htmlFor={entry.rowId} className="break-words leading-tight">
          {entry.label}
        </Label>
        <span className={cn(TYPE_BADGE_CLASS, "self-start")}>{entry.type}</span>
      </div>
      <div className="min-w-0 flex-1">
        {entry.type === "pre" || entry.type === "sql" ? (
          <textarea
            id={entry.rowId}
            aria-label="Value"
            value={entry.value}
            rows={Math.min(12, Math.max(3, entry.value.split("\n").length))}
            readOnly={readOnly}
            disabled={readOnly}
            onChange={(e) => onValueChange(e.target.value)}
            className={cn(TEXTAREA_BASE_CLASS, "font-mono whitespace-pre")}
            spellCheck={false}
          />
        ) : entry.type === "boolean" ? (
          <select
            id={entry.rowId}
            aria-label="Value"
            value={entry.value === "true" ? "true" : "false"}
            disabled={readOnly}
            onChange={(e) => onValueChange(e.target.value)}
            className={cn(SELECT_CLASS, "w-full")}
          >
            <option value="false">false</option>
            <option value="true">true</option>
          </select>
        ) : (
          <Input
            id={entry.rowId}
            aria-label="Value"
            type={entry.type === "number" ? "number" : "text"}
            value={entry.value}
            readOnly={readOnly}
            disabled={readOnly}
            onChange={(e) => onValueChange(e.target.value)}
          />
        )}
      </div>
    </div>
  );
}

/**
 * Presentational form shell shared by the node and edge property panels —
 * a list of `PropertyRow`s plus a Save button (edit mode only). It only
 * knows about the `UsePropertiesFormReturn` contract, never about nodes vs
 * edges, so both `usePropertiesForm` and `useEdgePropertiesForm` feed it.
 */
function PropertyEntryForm({
  entries,
  readOnly,
  updateEntryValue,
  handleSave,
  onSaved,
}: UsePropertiesFormReturn & { onSaved?: () => void }) {
  return (
    <form
      className="flex min-h-0 flex-1 flex-col gap-4"
      onSubmit={(e) => {
        e.preventDefault();
        if (readOnly) return;
        handleSave();
        onSaved?.();
      }}
    >
      {/* Only the property rows scroll; the Save footer below stays pinned so
          it's reachable no matter how many rows the element has. */}
      <div
        className={cn(
          "min-h-0 flex-1 overflow-y-auto",
          stackVariants({ direction: "col", gap: "md" }),
        )}
      >
        {entries.map((entry) => (
          <PropertyRow
            key={entry.rowId}
            entry={entry}
            readOnly={readOnly}
            onValueChange={(v) => updateEntryValue(entry.rowId, v)}
          />
        ))}
      </div>
      {!readOnly && (
        <div className="shrink-0 border-t border-border bg-background pt-4">
          <Button type="submit" className="w-full">
            Save
          </Button>
        </div>
      )}
    </form>
  );
}

/**
 * `"edit"` — value inputs are editable and a Save button submits the
 * changes; `"display"` — every control is disabled and there is no Save
 * button. Labels and types are read-only in both modes.
 */
type PropertyFormMode = "edit" | "display";

export interface PropertiesFormProps {
  node: FixedLayoutNode;
  mode: PropertyFormMode;
  /** Called after a successful Save (e.g. to close the drawer). */
  onSaved?: () => void;
}

export function PropertiesForm({ node, mode, onSaved }: PropertiesFormProps) {
  return <PropertyEntryForm {...usePropertiesForm({ node, mode })} onSaved={onSaved} />;
}

export interface EdgePropertiesFormProps {
  edge: FlowEdge;
  mode: PropertyFormMode;
  /** Called after a successful Save (e.g. to close the drawer). */
  onSaved?: () => void;
}

export function EdgePropertiesForm({ edge, mode, onSaved }: EdgePropertiesFormProps) {
  return <PropertyEntryForm {...useEdgePropertiesForm({ edge, mode })} onSaved={onSaved} />;
}
