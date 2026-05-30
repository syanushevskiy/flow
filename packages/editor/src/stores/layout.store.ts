import { proxy } from "valtio";
import {
  DEFAULT_EDGE_ROUTING,
  DEFAULT_NODE_SPACING,
  type EdgeRouting,
  type LayoutDirection,
} from "com.db.tws.xsight.flow.core";

/**
 * Holds the active layout direction, node spacing, and edge-routing mode
 * plus the "initial" snapshot captured after the first auto-layout. Discard
 * Changes reverts to that snapshot so toggling Vertical → editing → Discard
 * returns the user to whatever direction the flow loaded with.
 */
export interface LayoutState {
  direction: LayoutDirection;
  nodeSpacing: number;
  edgeRouting: EdgeRouting;
  initialDirection: LayoutDirection;
  initialNodeSpacing: number;
  initialEdgeRouting: EdgeRouting;
}

const DEFAULT_DIRECTION: LayoutDirection = "horizontal";

export const layoutState = proxy<LayoutState>({
  direction: DEFAULT_DIRECTION,
  nodeSpacing: DEFAULT_NODE_SPACING,
  edgeRouting: DEFAULT_EDGE_ROUTING,
  initialDirection: DEFAULT_DIRECTION,
  initialNodeSpacing: DEFAULT_NODE_SPACING,
  initialEdgeRouting: DEFAULT_EDGE_ROUTING,
});

export function setDirection(direction: LayoutDirection) {
  layoutState.direction = direction;
}

export function setNodeSpacing(nodeSpacing: number) {
  layoutState.nodeSpacing = nodeSpacing;
}

export function setEdgeRouting(edgeRouting: EdgeRouting) {
  layoutState.edgeRouting = edgeRouting;
}

/** Marks the current direction + spacing + routing as the "initial" the user can revert to. */
export function captureInitialLayout() {
  layoutState.initialDirection = layoutState.direction;
  layoutState.initialNodeSpacing = layoutState.nodeSpacing;
  layoutState.initialEdgeRouting = layoutState.edgeRouting;
}

/** Reverts direction + spacing + routing to the values captured by {@link captureInitialLayout}. */
export function resetLayout() {
  layoutState.direction = layoutState.initialDirection;
  layoutState.nodeSpacing = layoutState.initialNodeSpacing;
  layoutState.edgeRouting = layoutState.initialEdgeRouting;
}

/** Full reset including the "initial" snapshot — for test teardown and resetEditor(). */
export function resetLayoutStore() {
  layoutState.direction = DEFAULT_DIRECTION;
  layoutState.nodeSpacing = DEFAULT_NODE_SPACING;
  layoutState.edgeRouting = DEFAULT_EDGE_ROUTING;
  layoutState.initialDirection = DEFAULT_DIRECTION;
  layoutState.initialNodeSpacing = DEFAULT_NODE_SPACING;
  layoutState.initialEdgeRouting = DEFAULT_EDGE_ROUTING;
}
