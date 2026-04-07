import type { FlowMessage } from "./types";
import { flowMessageSchema } from "./validation";

export function sendMessage(message: FlowMessage, targetOrigin: string): void {
  window.parent.postMessage(message, targetOrigin);
}

export function onMessage(
  callback: (message: FlowMessage) => void,
  allowedOrigins: string[],
): () => void {
  function handler(event: MessageEvent) {
    if (!allowedOrigins.includes(event.origin)) {
      console.warn(`Message from untrusted origin: ${event.origin}`);
      return;
    }

    const result = flowMessageSchema.safeParse(event.data);
    if (!result.success) {
      console.warn("Invalid flow message:", result.error.issues);
      return;
    }

    callback(result.data as FlowMessage);
  }

  window.addEventListener("message", handler);
  return () => window.removeEventListener("message", handler);
}
