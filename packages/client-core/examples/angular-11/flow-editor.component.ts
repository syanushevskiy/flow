// Angular 11. Copy this file into your app: it is app code, compiled by your
// own Angular compiler, so no Angular library format is involved.
// It keeps working after an upgrade: declare it in an NgModule up to
// Angular 18; from Angular 19 components are standalone by default, so
// import it directly instead (`imports: [FlowEditorComponent]`).
import {
  Component,
  ElementRef,
  EventEmitter,
  Input,
  NgZone,
  OnChanges,
  OnDestroy,
  OnInit,
  Output,
  SimpleChanges,
  ViewChild,
} from "@angular/core";
import {
  createFlowEditor,
  ExecutionState,
  FlowDocument,
  FlowEditorHandle,
  FlowEvent,
} from "com.db.tws.xsight.flow.client-core";

/**
 * The Flow editor as an Angular component. `src` and `allowedOrigins` are
 * read once, when the component starts; `document` and `executionState` are
 * sent again whenever they change. Every editor event comes out of
 * `flowEvent` — switch on `event.type` to get a typed payload.
 */
@Component({
  selector: "app-flow-editor",
  template: `<div #host class="flow-editor-host"></div>`,
  styles: [":host { display: block; }", ".flow-editor-host { width: 100%; height: 100%; }"],
})
export class FlowEditorComponent implements OnInit, OnChanges, OnDestroy {
  @Input() src!: string;
  @Input() allowedOrigins: string[] = [];
  @Input() document: FlowDocument | null = null;
  @Input() executionState: ExecutionState | null = null;
  @Output() flowEvent = new EventEmitter<FlowEvent>();
  @ViewChild("host", { static: true }) host!: ElementRef<HTMLElement>;

  private editor: FlowEditorHandle | null = null;

  constructor(private zone: NgZone) {}

  ngOnInit(): void {
    // Outside Angular's zone: the editor's pan and zoom events would
    // otherwise run change detection on every frame.
    this.editor = this.zone.runOutsideAngular(() =>
      createFlowEditor({
        container: this.host.nativeElement,
        src: this.src,
        allowedOrigins: this.allowedOrigins,
      }),
    );
    // Back inside the zone for the app's own handlers.
    this.editor.onAny((event) => this.zone.run(() => this.flowEvent.emit(event)));
    if (this.document) this.editor.loadFlow(this.document);
    if (this.executionState) this.editor.setExecutionState(this.executionState);
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (!this.editor) return; // the first values are sent in ngOnInit
    if (changes["document"] && this.document) this.editor.loadFlow(this.document);
    if (changes["executionState"] && this.executionState) {
      this.editor.setExecutionState(this.executionState);
    }
  }

  ngOnDestroy(): void {
    if (this.editor) this.editor.destroy();
  }
}
