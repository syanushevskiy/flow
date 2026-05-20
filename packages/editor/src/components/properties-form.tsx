import type { FixedLayoutNode } from "com.db.tws.xsight.flow.api";
import { Button, Input, Label, cn, stackVariants } from "com.db.tws.xsight.flow.components";
import { usePropertiesForm, type PropertyEntry } from "../hooks/use-properties-form";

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
 * presentation: receives the entry + `readOnly` and forwards value
 * changes via the callback. No hooks, no intermediate variables; the
 * "what input do I render for this type" branching lives in JSX
 * conditionals so the row is still one function body of JSX.
 */
function PropertyRow({ entry, readOnly, onValueChange }: PropertyRowProps) {
  return (
    <div
      className={cn(stackVariants({ direction: "col", gap: "xs" }), "rounded-md border p-2")}
      data-testid="property-row"
      data-source={entry.source}
    >
      <div className="flex items-center justify-between gap-2">
        <Label htmlFor={entry.rowId}>{entry.label}</Label>
        <span className={TYPE_BADGE_CLASS}>{entry.type}</span>
      </div>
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
          className={SELECT_CLASS}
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
  );
}

export interface PropertiesFormProps {
  node: FixedLayoutNode;
  /**
   * `"edit"` — value inputs are editable and a Save button submits the
   * changes; `"display"` — every control is disabled and there is no
   * Save button. Labels and types are read-only in both modes.
   */
  mode: "edit" | "display";
}

export function PropertiesForm({ node, mode }: PropertiesFormProps) {
  const { entries, readOnly, updateEntryValue, handleSave } = usePropertiesForm({ node, mode });
  return (
    <form
      className={cn(stackVariants({ direction: "col", gap: "md" }))}
      onSubmit={(e) => {
        e.preventDefault();
        if (!readOnly) handleSave();
      }}
    >
      {entries.map((entry) => (
        <PropertyRow
          key={entry.rowId}
          entry={entry}
          readOnly={readOnly}
          onValueChange={(v) => updateEntryValue(entry.rowId, v)}
        />
      ))}
      {!readOnly && <Button type="submit">Save</Button>}
    </form>
  );
}
