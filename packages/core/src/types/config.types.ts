export interface ToolbarConfig {
  [key: string]: unknown;
}

/** Valid ring types — shared between types and runtime validation. */
export const RING_TYPES = ["outer", "inset"] as const;

/** Ring placement type: `"outer"` (default gap) or `"inset"` (hugs the node border). */
export type RingType = (typeof RING_TYPES)[number];

export interface FlowConfig {
  theme?: string;
  /** When `true`, the editor renders in dark mode. */
  darkMode?: boolean;
  /** Global ring placement type applied to all status ring nodes. */
  ringType?: RingType;
  readOnly?: boolean;
  toolbar?: ToolbarConfig;
}
