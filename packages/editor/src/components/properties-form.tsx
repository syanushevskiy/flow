import type { FixedLayoutNode, FlowEdge } from "com.db.tws.xsight.flow.api";
import { Button, Input, Label, cn, stackVariants } from "com.db.tws.xsight.flow.components";
import {
  usePropertiesForm,
  type PropertyEntry,
  type UsePropertiesFormReturn,
} from "../hooks/use-properties-form";
import { useEdgePropertiesForm } from "../hooks/use-edge-properties-form";
import { ConditionBuilder } from "./condition-builder";

const TYPE_BADGE_CLASS =
  "text-[10px] uppercase tracking-wide text-muted-foreground bg-muted px-1.5 py-0.5 rounded";

const TEXTAREA_BASE_CLASS =
  "flex w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50";

const SELECT_CLASS =
  "h-10 rounded-md border border-input bg-background px-2 text-sm disabled:cursor-not-allowed disabled:opacity-50";

/**
 * How a form lays its rows out:
 *  - `"inline"` — label + type badge in a fixed-width left column, the
 *    value on the right: one line per row (for a wide panel).
 *  - `"stacked"` — label + badge on a line above a full-width value: fits
 *    a narrow panel (the popover anchored next to a node or edge).
 */
export type PropertyFormLayout = "inline" | "stacked";

interface PropertyValueControlProps {
  entry: PropertyEntry;
  readOnly: boolean;
  onValueChange: (next: string) => void;
}

/** The value input for one row — textarea, true/false select, or text/number input. */
function PropertyValueControl({ entry, readOnly, onValueChange }: PropertyValueControlProps) {
  if (entry.type === "pre" || entry.type === "sql") {
    return (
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
    );
  }
  if (entry.type === "boolean") {
    return (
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
    );
  }
  return (
    <Input
      id={entry.rowId}
      aria-label="Value"
      type={entry.type === "number" ? "number" : "text"}
      value={entry.value}
      readOnly={readOnly}
      disabled={readOnly}
      onChange={(e) => onValueChange(e.target.value)}
    />
  );
}

interface PropertyRowProps {
  entry: PropertyEntry;
  readOnly: boolean;
  layout: PropertyFormLayout;
  onValueChange: (next: string) => void;
}

/**
 * One label/type/value row — shared by edit and display modes and by both
 * layouts (see {@link PropertyFormLayout}). Pure presentation: receives the
 * entry + `readOnly` and forwards value changes via the callback.
 */
function PropertyRow({ entry, readOnly: formReadOnly, layout, onValueChange }: PropertyRowProps) {
  // A row can opt into read-only even in an editable form (a derived value).
  const readOnly = formReadOnly || entry.readOnly === true;
  const control = (
    <PropertyValueControl entry={entry} readOnly={readOnly} onValueChange={onValueChange} />
  );

  if (layout === "stacked") {
    return (
      <div className="flex flex-col gap-1.5" data-testid="property-row" data-source={entry.source}>
        <div className="flex items-center justify-between gap-2">
          <Label htmlFor={entry.rowId} className="min-w-0 break-words leading-tight">
            {entry.label}
          </Label>
          <span className={cn(TYPE_BADGE_CLASS, "shrink-0")}>{entry.type}</span>
        </div>
        {control}
      </div>
    );
  }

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
      <div className="min-w-0 flex-1">{control}</div>
    </div>
  );
}

interface PropertyEntryFormProps extends UsePropertiesFormReturn {
  layout: PropertyFormLayout;
  onSaved?: () => void;
  onCancel?: () => void;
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
  condition,
  layout,
  onSaved,
  onCancel,
}: PropertyEntryFormProps) {
  const stacked = layout === "stacked";
  return (
    <form
      className={cn("flex min-h-0 flex-1 flex-col", !stacked && "gap-4")}
      onSubmit={(e) => {
        e.preventDefault();
        if (readOnly) return;
        // A refused save (an unfinished condition rule) keeps the form open.
        if (handleSave()) onSaved?.();
      }}
    >
      {/* Only the property rows scroll; the Save footer below stays pinned so
          it's reachable no matter how many rows the element has. */}
      <div
        data-testid="property-rows"
        className={cn(
          "min-h-0 flex-1 overflow-y-auto",
          stackVariants({ direction: "col", gap: "md" }),
          stacked && "p-3",
        )}
      >
        {entries.map((entry) =>
          entry.source === "edge:condition" && condition ? (
            <div key={entry.rowId} data-testid="property-row" data-source={entry.source}>
              <ConditionBuilder state={condition} />
            </div>
          ) : (
            <PropertyRow
              key={entry.rowId}
              entry={entry}
              readOnly={readOnly}
              layout={layout}
              onValueChange={(v) => updateEntryValue(entry.rowId, v)}
            />
          ),
        )}
      </div>
      {!readOnly &&
        (stacked ? (
          <div className="flex shrink-0 justify-end gap-2 border-t border-border bg-card px-3 py-2">
            {onCancel && (
              <Button type="button" variant="ghost" size="sm" onClick={onCancel}>
                Cancel
              </Button>
            )}
            <Button type="submit" size="sm">
              Save
            </Button>
          </div>
        ) : (
          <div className="flex shrink-0 gap-2 border-t border-border bg-background pt-4">
            {onCancel && (
              <Button type="button" variant="outline" className="flex-1" onClick={onCancel}>
                Cancel
              </Button>
            )}
            <Button type="submit" className="flex-1">
              Save
            </Button>
          </div>
        ))}
    </form>
  );
}

/**
 * `"edit"` — value inputs are editable and a Save button submits the
 * changes; `"display"` — every control is disabled and there is no Save
 * button. Labels and types are read-only in both modes.
 */
type PropertyFormMode = "edit" | "display";

interface PropertyFormShellProps {
  mode: PropertyFormMode;
  /** Row layout — `"inline"` (default) or `"stacked"`, see {@link PropertyFormLayout}. */
  layout?: PropertyFormLayout;
  /** Called after a successful Save (e.g. to close the form). */
  onSaved?: () => void;
  /** When set, a Cancel button renders next to Save and calls this. */
  onCancel?: () => void;
}

export interface PropertiesFormProps extends PropertyFormShellProps {
  node: FixedLayoutNode;
}

export function PropertiesForm({
  node,
  mode,
  layout = "inline",
  onSaved,
  onCancel,
}: PropertiesFormProps) {
  return (
    <PropertyEntryForm
      {...usePropertiesForm({ node, mode })}
      layout={layout}
      onSaved={onSaved}
      onCancel={onCancel}
    />
  );
}

export interface EdgePropertiesFormProps extends PropertyFormShellProps {
  edge: FlowEdge;
}

export function EdgePropertiesForm({
  edge,
  mode,
  layout = "inline",
  onSaved,
  onCancel,
}: EdgePropertiesFormProps) {
  return (
    <PropertyEntryForm
      {...useEdgePropertiesForm({ edge, mode })}
      layout={layout}
      onSaved={onSaved}
      onCancel={onCancel}
    />
  );
}
