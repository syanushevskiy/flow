import { createContext, useContext } from "react";
import type { HandleOrientation } from "./handle-orientation-context";
import type { AppendixPosition } from "./node-appendix";

/**
 * Editor-level toggle: whether every node should render its appendix slot.
 * Default `false` so nodes outside any provider stay clean.
 */
export interface AppendixContextValue {
  enabled: boolean;
}

export const AppendixContext = createContext<AppendixContextValue>({ enabled: false });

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
