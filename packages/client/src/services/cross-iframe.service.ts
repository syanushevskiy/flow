import type { FlowMessage } from "@flow/api";
import { sendMessage, onMessage } from "@flow/api";

export interface CrossIframeServiceConfig {
  allowedOrigins: string[];
}

export class CrossIframeService {
  private unsubscribe: (() => void) | null = null;
  private config: CrossIframeServiceConfig;

  constructor(config: CrossIframeServiceConfig) {
    this.config = config;
  }

  subscribe(callback: (message: FlowMessage) => void): () => void {
    this.unsubscribe = onMessage(callback, this.config.allowedOrigins);
    return this.unsubscribe;
  }

  send(message: FlowMessage): void {
    if (this.config.allowedOrigins.length > 0) {
      sendMessage(message, this.config.allowedOrigins[0]);
    }
  }

  destroy(): void {
    this.unsubscribe?.();
    this.unsubscribe = null;
  }
}
