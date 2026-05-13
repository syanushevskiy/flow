import { proxy } from "valtio";
import { MIN_NODE_SPACING, type LayoutDirection } from "com.db.tws.xsight.flow.core";

/**
 * Holds the active layout direction and node spacing plus the "initial"
 * snapshot captured after the first auto-layout. Discard Changes reverts
 * to that snapshot so toggling Vertical → editing → Discard returns the
 * user to whatever direction the flow loaded with.
 */
export interface LayoutState {
  direction: LayoutDirection;
  nodeSpacing: number;
  initialDirection: LayoutDirection;
  initialNodeSpacing: number;
}

const DEFAULT_DIRECTION: LayoutDirection = "horizontal";

export const layoutState = proxy<LayoutState>({
  direction: DEFAULT_DIRECTION,
  nodeSpacing: MIN_NODE_SPACING,
  initialDirection: DEFAULT_DIRECTION,
  initialNodeSpacing: MIN_NODE_SPACING,
});

export function setDirection(direction: LayoutDirection) {
  layoutState.direction = direction;
}

export function setNodeSpacing(nodeSpacing: number) {
  layoutState.nodeSpacing = nodeSpacing;
}

/** Marks the current direction + spacing as the "initial" the user can revert to. */
export function captureInitialLayout() {
  layoutState.initialDirection = layoutState.direction;
  layoutState.initialNodeSpacing = layoutState.nodeSpacing;
}

/** Reverts direction + spacing to the values captured by {@link captureInitialLayout}. */
export function resetLayout() {
  layoutState.direction = layoutState.initialDirection;
  layoutState.nodeSpacing = layoutState.initialNodeSpacing;
}

/** Full reset including the "initial" snapshot — for test teardown and resetEditor(). */
export function resetLayoutStore() {
  layoutState.direction = DEFAULT_DIRECTION;
  layoutState.nodeSpacing = MIN_NODE_SPACING;
  layoutState.initialDirection = DEFAULT_DIRECTION;
  layoutState.initialNodeSpacing = MIN_NODE_SPACING;
}
