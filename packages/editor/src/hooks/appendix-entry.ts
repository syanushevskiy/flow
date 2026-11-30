/** A structured `{ label, value, type }` data entry (rendered as a labelled row). */
export interface AppendixEntryShape {
  label: string;
  value: string;
  type: string;
}

export const isAppendixEntryShape = (v: unknown): v is AppendixEntryShape =>
  !!v &&
  typeof v === "object" &&
  typeof (v as { label?: unknown }).label === "string" &&
  typeof (v as { value?: unknown }).value === "string" &&
  typeof (v as { type?: unknown }).type === "string";
