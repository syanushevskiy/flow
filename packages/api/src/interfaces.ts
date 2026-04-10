import type { FlowEvent, FlowEventType } from "./events";
import type { FlowConfig } from "com.db.tws.xsight.flow.core";
import type { FlowData } from "./flow-data.types";

/** Contract for client-side flow communication */
export interface IFlowClient {
  sendFlowData(data: FlowData, config?: FlowConfig): void;
  onEvent<T extends FlowEventType>(type: T, callback: (event: FlowEvent<T>) => void): () => void;
  destroy(): void;
  readonly isReady: boolean;
}

/** Props for the FlowEditor iframe component */
export interface IFlowEditorProps {
  src?: string;
  className?: string;
  style?: React.CSSProperties;
  onLoad?: () => void;
  onError?: (error: Error) => void;
}
