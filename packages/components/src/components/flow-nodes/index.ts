import { InitiationNode } from "./initiation-node";
import { EndingNode } from "./ending-node";
import { RegularNode } from "./regular-node";
import { RunningNode } from "./running-node";
import { FailedNode } from "./failed-node";

export { BaseNode, type BaseNodeProps } from "./base-node";
export { InitiationNode } from "./initiation-node";
export { EndingNode } from "./ending-node";
export { RegularNode } from "./regular-node";
export { RunningNode } from "./running-node";
export { FailedNode } from "./failed-node";
export {
  NodeActionContext,
  useNodeActions,
  type NodeActionCallbacks,
} from "./node-action-context";

export const nodeTypes = {
  initiation: InitiationNode,
  ending: EndingNode,
  regular: RegularNode,
  running: RunningNode,
  failed: FailedNode,
} as const;
