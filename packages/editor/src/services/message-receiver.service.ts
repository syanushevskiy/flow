import type { FlowMessage, FlowEvent } from "com.db.tws.xsight.flow.api";
import { flowMessageSchema } from "./validation.service";

export interface MessageReceiverConfig {
  allowedOrigins: string[];
}

/**
 * Runs inside the iframe. Listens for FlowMessage from the host
 * and sends FlowEvent back to the host.
 */
export class MessageReceiverService {
  private cleanup: (() => void) | null = null;
  private config: MessageReceiverConfig;

  constructor(config: MessageReceiverConfig) {
    this.config = config;
  }

  /** Listen for incoming FlowMessage from the host */
  onMessage(callback: (message: FlowMessage) => void): () => void {
    const handler = (event: MessageEvent) => {
      if (
        this.config.allowedOrigins.length > 0 &&
        !this.config.allowedOrigins.includes(event.origin)
      ) {
        console.warn(`Message from untrusted origin: ${event.origin}`);
        return;
      }

      const result = flowMessageSchema.safeParse(event.data);
      if (!result.success) {
        return;
      }

      callback(result.data as FlowMessage);
    };

    window.addEventListener("message", handler);
    this.cleanup = () => window.removeEventListener("message", handler);
    return this.cleanup;
  }

  /** Send an event from the iframe to the host */
  sendEvent(event: FlowEvent): void {
    if (!window.parent || window.parent === window) return;

    // Post to all allowed origins — the browser only delivers
    // the message if the target window's origin matches.
    if (this.config.allowedOrigins.length === 0) {
      window.parent.postMessage(event, "*");
      return;
    }
    for (const origin of this.config.allowedOrigins) {
      window.parent.postMessage(event, origin);
    }
  }

  destroy(): void {
    this.cleanup?.();
    this.cleanup = null;
  }
}
