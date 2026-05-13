import { createContext, useContext } from "react";
import { Position } from "@xyflow/react";

export type HandleOrientation = "horizontal" | "vertical";

interface HandlePair {
  /** Where the incoming (target) handle attaches. */
  target: Position;
  /** Where the outgoing (source) handle attaches. */
  source: Position;
  /** Axis along which `handleOffset` should push the handles. */
  axis: "x" | "y";
}

const ORIENTATION_TO_HANDLES: Record<HandleOrientation, HandlePair> = {
  horizontal: { target: Position.Left, source: Position.Right, axis: "x" },
  vertical: { target: Position.Top, source: Position.Bottom, axis: "y" },
};

/** Context-provided layout direction. Defaults to `"horizontal"` so nodes work outside any provider. */
export const HandleOrientationContext = createContext<HandleOrientation>("horizontal");

/** Resolves the current orientation into the concrete `target` / `source` `Position` pair plus axis. */
export function useHandleOrientation(): HandlePair {
  return ORIENTATION_TO_HANDLES[useContext(HandleOrientationContext)];
}
