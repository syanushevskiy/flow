export interface ToolbarConfig {
  [key: string]: unknown;
}

export interface FlowConfig {
  theme?: string;
  readOnly?: boolean;
  toolbar?: ToolbarConfig;
}
