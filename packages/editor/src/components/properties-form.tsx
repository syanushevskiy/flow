import { useContext, useEffect, useMemo, useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import type { FixedLayoutNode } from "com.db.tws.xsight.flow.api";
import { Button, Input, Label, cn, stackVariants } from "com.db.tws.xsight.flow.components";
import { EditorContext } from "../providers/editor.provider";
import { updateNodeProperties } from "../stores/flow.store";

type EntryType = "string" | "number" | "boolean";

interface DataEntry {
  rowId: string;
  label: string;
  type: EntryType;
  value: string;
}

const RESERVED_DATA_KEYS = new Set(["title", "subTitle", "description", "status", "actions"]);

function inferType(value: unknown): EntryType {
  if (typeof value === "number") return "number";
  if (typeof value === "boolean") return "boolean";
  return "string";
}

function stringifyValue(value: unknown): string {
  if (value === null || value === undefined) return "";
  if (typeof value === "object") return JSON.stringify(value);
  return String(value);
}

function coerce(value: string, type: EntryType): unknown {
  switch (type) {
    case "number": {
      const n = Number(value);
      return Number.isFinite(n) ? n : 0;
    }
    case "boolean":
      return value === "true";
    default:
      return value;
  }
}

function splitEditableData(data: Record<string, unknown>): {
  entries: DataEntry[];
  hidden: Record<string, unknown>;
} {
  const entries: DataEntry[] = [];
  const hidden: Record<string, unknown> = {};
  let i = 0;
  for (const [key, value] of Object.entries(data)) {
    if (RESERVED_DATA_KEYS.has(key)) continue;
    if (key.startsWith("ringWave")) {
      hidden[key] = value;
      continue;
    }
    entries.push({
      rowId: `row-${i++}`,
      label: key,
      type: inferType(value),
      value: stringifyValue(value),
    });
  }
  return { entries, hidden };
}

export interface PropertiesFormProps {
  node: FixedLayoutNode;
}

export function PropertiesForm({ node }: PropertiesFormProps) {
  const editor = useContext(EditorContext);

  const initial = useMemo(() => splitEditableData(node.data), [node.id, node.data]);

  const [title, setTitle] = useState(node.title);
  const [subTitle, setSubTitle] = useState(node.subTitle ?? "");
  const [description, setDescription] = useState(node.description ?? "");
  const [entries, setEntries] = useState<DataEntry[]>(initial.entries);
  const [hidden, setHidden] = useState<Record<string, unknown>>(initial.hidden);
  const [nextRowId, setNextRowId] = useState(initial.entries.length);

  useEffect(() => {
    setTitle(node.title);
    setSubTitle(node.subTitle ?? "");
    setDescription(node.description ?? "");
    setEntries(initial.entries);
    setHidden(initial.hidden);
    setNextRowId(initial.entries.length);
  }, [node.id, initial]);

  const updateEntry = (rowId: string, patch: Partial<DataEntry>) => {
    setEntries((prev) => prev.map((e) => (e.rowId === rowId ? { ...e, ...patch } : e)));
  };

  const removeEntry = (rowId: string) => {
    setEntries((prev) => prev.filter((e) => e.rowId !== rowId));
  };

  const addEntry = () => {
    const rowId = `row-${nextRowId}`;
    setNextRowId((n) => n + 1);
    setEntries((prev) => [...prev, { rowId, label: "", type: "string", value: "" }]);
  };

  const handleSave = () => {
    const editable: Record<string, unknown> = {};
    for (const e of entries) {
      const key = e.label.trim();
      if (!key) continue;
      editable[key] = coerce(e.value, e.type);
    }
    const updated = updateNodeProperties(node.id, {
      title,
      subTitle: subTitle || undefined,
      description: description || undefined,
      data: { ...hidden, ...editable },
    });
    if (updated && editor) {
      editor.sendEvent({
        type: "NODE_UPDATED",
        payload: { nodeId: updated.id, node: updated },
      });
    }
  };

  return (
    <form
      className={cn(stackVariants({ direction: "col", gap: "md" }))}
      onSubmit={(e) => {
        e.preventDefault();
        handleSave();
      }}
    >
      <div className={cn(stackVariants({ direction: "col", gap: "xs" }))}>
        <Label htmlFor="prop-title">Title</Label>
        <Input id="prop-title" value={title} onChange={(e) => setTitle(e.target.value)} />
      </div>

      <div className={cn(stackVariants({ direction: "col", gap: "xs" }))}>
        <Label htmlFor="prop-subtitle">Subtitle</Label>
        <Input id="prop-subtitle" value={subTitle} onChange={(e) => setSubTitle(e.target.value)} />
      </div>

      <div className={cn(stackVariants({ direction: "col", gap: "xs" }))}>
        <Label htmlFor="prop-description">Description</Label>
        <textarea
          id="prop-description"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          rows={3}
          className="flex w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
        />
      </div>

      <div className={cn(stackVariants({ direction: "col", gap: "sm" }))}>
        <div className="flex items-center justify-between">
          <Label>Data</Label>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={addEntry}
            aria-label="Add data entry"
          >
            <Plus className="h-4 w-4" />
          </Button>
        </div>

        {entries.length === 0 ? (
          <p className="text-sm text-muted-foreground">No data entries.</p>
        ) : (
          entries.map((entry) => (
            <div
              key={entry.rowId}
              className={cn(
                stackVariants({ direction: "col", gap: "xs" }),
                "rounded-md border p-2",
              )}
              data-testid="data-entry"
            >
              <div className="flex gap-2">
                <Input
                  aria-label="Label"
                  placeholder="label"
                  value={entry.label}
                  onChange={(e) => updateEntry(entry.rowId, { label: e.target.value })}
                />
                <select
                  aria-label="Type"
                  value={entry.type}
                  onChange={(e) => updateEntry(entry.rowId, { type: e.target.value as EntryType })}
                  className="h-10 rounded-md border border-input bg-background px-2 text-sm"
                >
                  <option value="string">string</option>
                  <option value="number">number</option>
                  <option value="boolean">boolean</option>
                </select>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  onClick={() => removeEntry(entry.rowId)}
                  aria-label="Remove data entry"
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
              {entry.type === "boolean" ? (
                <select
                  aria-label="Value"
                  value={entry.value === "true" ? "true" : "false"}
                  onChange={(e) => updateEntry(entry.rowId, { value: e.target.value })}
                  className="h-10 rounded-md border border-input bg-background px-2 text-sm"
                >
                  <option value="false">false</option>
                  <option value="true">true</option>
                </select>
              ) : (
                <Input
                  aria-label="Value"
                  placeholder="value"
                  type={entry.type === "number" ? "number" : "text"}
                  value={entry.value}
                  onChange={(e) => updateEntry(entry.rowId, { value: e.target.value })}
                />
              )}
            </div>
          ))
        )}
      </div>

      <Button type="submit">Save</Button>
    </form>
  );
}
