// Current Angular (written for Angular 22): a page that shows a flow and
// reacts to the editor's events.
import { Component, signal } from "@angular/core";
import { FlowDocument, FlowEvent } from "com.db.tws.xsight.flow.client-core";
import { FlowEditorComponent } from "./flow-editor.component";

@Component({
  selector: "app-flow-page",
  imports: [FlowEditorComponent],
  template: `
    <app-flow-editor
      class="flow-editor"
      [src]="editorUrl"
      [allowedOrigins]="allowedOrigins"
      [document]="flowDocument()"
      (flowEvent)="onFlowEvent($event)"
    />
    @if (lastSaved(); as saved) {
      <p>Saved: {{ saved }}</p>
    }
  `,
  styles: `
    .flow-editor {
      display: block;
      height: 600px;
    }
  `,
})
export class FlowPageComponent {
  readonly editorUrl = "https://cdn.example.com/xsight-flow/";
  readonly allowedOrigins = ["https://cdn.example.com"];

  readonly flowDocument = signal<FlowDocument>({
    data: {
      nodes: [
        { id: "request", type: "initiation", title: "Request received" },
        { id: "review", type: "regular", title: "Manual review" },
        { id: "done", type: "ending", title: "Done" },
      ],
      edges: [
        { id: "request-review", source: "request", target: "review" },
        { id: "review-done", source: "review", target: "done" },
      ],
    },
  });

  readonly lastSaved = signal<string | null>(null);

  onFlowEvent(event: FlowEvent): void {
    switch (event.type) {
      case "NODE_UPDATED":
        // `event.payload` is a NodeUpdatedPayload here: no cast needed.
        this.lastSaved.set(`${event.payload.node.title} (${event.payload.changes.length} changes)`);
        break;
      case "NODE_ACTION_CLICK":
        console.log(`Action ${event.payload.actionId} on node ${event.payload.nodeId}`);
        break;
      case "FLOW_ERROR":
        console.error(`Flow editor error ${event.payload.code}: ${event.payload.message}`);
        break;
    }
  }
}
