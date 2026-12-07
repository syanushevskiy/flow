// Angular 11: a page that shows a flow and reacts to the editor's events.
import { CommonModule } from "@angular/common";
import { Component, NgModule } from "@angular/core";
import { FlowDocument, FlowEvent } from "com.db.tws.xsight.flow.client-core";
import { FlowEditorModule } from "./flow-editor.module";

@Component({
  selector: "app-flow-page",
  template: `
    <app-flow-editor
      class="flow-editor"
      [src]="editorUrl"
      [allowedOrigins]="allowedOrigins"
      [document]="flowDocument"
      (flowEvent)="onFlowEvent($event)"
    ></app-flow-editor>
    <p *ngIf="lastSaved">Saved: {{ lastSaved }}</p>
  `,
  styles: [".flow-editor { display: block; height: 600px; }"],
})
export class FlowPageComponent {
  readonly editorUrl = "https://cdn.example.com/xsight-flow/";
  readonly allowedOrigins = ["https://cdn.example.com"];

  flowDocument: FlowDocument = {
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
  };

  lastSaved: string | null = null;

  onFlowEvent(event: FlowEvent): void {
    switch (event.type) {
      case "NODE_UPDATED":
        // `event.payload` is a NodeUpdatedPayload here: no cast needed.
        this.lastSaved = `${event.payload.node.title} (${event.payload.changes.length} changes)`;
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

@NgModule({
  imports: [CommonModule, FlowEditorModule],
  declarations: [FlowPageComponent],
  exports: [FlowPageComponent],
})
export class FlowPageModule {}
