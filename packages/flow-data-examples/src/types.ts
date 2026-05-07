import type { FlowData } from "com.db.tws.xsight.flow.api";
import type { FlowConfig } from "com.db.tws.xsight.flow.api";

export interface FlowDataExample {
  name: string;
  description: string;
  data: FlowData;
  config?: FlowConfig;
}
