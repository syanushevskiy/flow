import { createContext, useContext } from "react";
import type { HandleOrientation } from "./handle-orientation-context";
import type { AppendixPosition } from "./node-appendix";

/**
 * Editor-level wiring for the per-node appendix slot.
 *
 * - `enabledFor(nodeId)` resolves the effective visibility for a single
 *   node. Editor implementations combine a global toggle with a per-node
 *   override (`overrides.get(id) ?? global`).
 * - `onToggle(nodeId)`, when provided, lets BaseNode render an inline
 *   per-node toggle button on the header. The button stays hidden when
 *   `onToggle` is `undefined` (e.g. in unit tests with read-only context).
 */
export interface AppendixContextValue {
  enabledFor: (nodeId: string) => boolean;
  onToggle?: (nodeId: string) => void;
}

const DEFAULT: AppendixContextValue = {
  enabledFor: () => false,
};

export const AppendixContext = createContext<AppendixContextValue>(DEFAULT);

export function useAppendix(): AppendixContextValue {
  return useContext(AppendixContext);
}

/**
 * Picks the appendix side that doesn't collide with edge routing. Edges run
 * along the orientation axis (horizontal → left/right), so the appendix
 * goes on the perpendicular side.
 */
export const APPENDIX_POSITION_FOR_ORIENTATION: Record<HandleOrientation, AppendixPosition> = {
  horizontal: "bottom",
  vertical: "right",
};

export function resolveAppendixPosition(orientation: HandleOrientation): AppendixPosition {
  return APPENDIX_POSITION_FOR_ORIENTATION[orientation];
}
