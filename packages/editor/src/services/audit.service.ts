export interface AuditEvent {
  action: string;
  category: "auth" | "data" | "config" | "security";
  timestamp: number;
  metadata?: Record<string, string | number>;
}

export interface AuditService {
  log(event: AuditEvent): void;
  flush(): Promise<void>;
}

export class ConsoleAuditService implements AuditService {
  private buffer: AuditEvent[] = [];

  log(event: AuditEvent): void {
    this.buffer.push(event);
    console.info("[Audit]", event.action, event.category, event.metadata);
  }

  async flush(): Promise<void> {
    this.buffer = [];
  }
}
