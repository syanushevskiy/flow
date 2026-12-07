import type { PropertyChange, PropertyChangeField } from "com.db.tws.xsight.flow.api";
import { isAppendixEntryShape } from "./appendix-entry";
import type { PropertyEntry } from "./use-properties-form";

interface ChangeTarget {
  field: PropertyChangeField;
  key?: string;
}

/**
 * Where a form row's value is stored on its node/edge. The edge `Condition`
 * row stands for the condition builder, which writes `data.condition`.
 */
function changeTargetOf(entry: PropertyEntry): ChangeTarget | null {
  switch (entry.source) {
    case "top:title":
      return { field: "title" };
    case "top:subTitle":
      return { field: "subTitle" };
    case "top:description":
      return { field: "description" };
    case "edge:label":
      return { field: "label" };
    case "data:struct":
    case "data:raw":
    case "edge:condition":
      return entry.dataKey ? { field: "data", key: entry.dataKey } : null;
    default:
      return null;
  }
}

/** A node or edge — anything with top-level fields and an optional `data` bag. */
type StoredElement = object;

/**
 * The stored value a change target points at. A structured data entry
 * (`{ label, value, type }`) reports its `value` — that is what the user
 * edits; the wrapper is form chrome.
 */
function readStored(element: StoredElement, { field, key }: ChangeTarget): unknown {
  const fields = element as Record<string, unknown>;
  if (field !== "data") return fields[field];
  const data = fields.data as Record<string, unknown> | undefined;
  const stored = key === undefined ? undefined : data?.[key];
  return isAppendixEntryShape(stored) ? stored.value : stored;
}

/**
 * A plain copy of a stored value, safe to post to the host. The element the
 * form was opened on is a render snapshot, whose nested objects (an edge's
 * condition AST, a node's data object) are tracking proxies — and
 * postMessage's structured clone throws on a proxy, so an EDGE_UPDATED
 * carrying one never arrives.
 */
const plainCopy = (value: unknown): unknown =>
  value !== null && typeof value === "object"
    ? (JSON.parse(JSON.stringify(value)) as unknown)
    : value;

/** Value equality for stored values: primitives by identity, objects by content. */
function sameValue(a: unknown, b: unknown): boolean {
  if (Object.is(a, b)) return true;
  if (a === null || b === null || typeof a !== "object" || typeof b !== "object") return false;
  return JSON.stringify(a) === JSON.stringify(b);
}

/**
 * Exactly what a properties-form Save changed: one {@link PropertyChange}
 * per form row whose STORED value differs between the element before the
 * save and the element the store returned after it — so a row that was
 * retyped to the same value, or a blank subtitle that stays unset, reports
 * nothing. Rows are reported in form order, with plain copies of the
 * values (see {@link plainCopy}).
 */
export function collectPropertyChanges(
  entries: readonly PropertyEntry[],
  before: StoredElement,
  after: StoredElement,
): PropertyChange[] {
  return entries.flatMap((entry): PropertyChange[] => {
    const target = changeTargetOf(entry);
    if (!target) return [];
    const previous = readStored(before, target);
    const value = readStored(after, target);
    if (sameValue(previous, value)) return [];
    return [
      { ...target, label: entry.label, previous: plainCopy(previous), value: plainCopy(value) },
    ];
  });
}
