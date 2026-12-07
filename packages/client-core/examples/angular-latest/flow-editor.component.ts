// Current Angular (written for Angular 22): a standalone component with
// signal inputs and outputs. Copy this file into your app.
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  NgZone,
  afterNextRender,
  effect,
  inject,
  input,
  output,
  signal,
  viewChild,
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
 * read once, when the editor starts; `document` and `executionState` are
 * sent again whenever they change. Every editor event comes out of
 * `flowEvent` — switch on `event.type` to get a typed payload.
 */
@Component({
  selector: "app-flow-editor",
  template: `<div #host class="flow-editor-host"></div>`,
  styles: `
    :host {
      display: block;
    }
    .flow-editor-host {
      width: 100%;
      height: 100%;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class FlowEditorComponent {
  readonly src = input.required<string>();
  readonly allowedOrigins = input.required<string[]>();
  readonly document = input<FlowDocument | null>(null);
  readonly executionState = input<ExecutionState | null>(null);
  readonly flowEvent = output<FlowEvent>();

  private readonly host = viewChild.required<ElementRef<HTMLElement>>("host");
  private readonly editor = signal<FlowEditorHandle | null>(null);

  constructor() {
    const zone = inject(NgZone);

    // The editor needs the real element, so it starts after the first
    // render — in the browser only, which keeps server rendering safe.
    afterNextRender(() => {
      // Outside the zone (zone-based apps): pan and zoom events would
      // otherwise run change detection on every frame. In zoneless apps
      // both calls simply run the function.
      const editor = zone.runOutsideAngular(() =>
        createFlowEditor({
          container: this.host().nativeElement,
          src: this.src(),
          allowedOrigins: this.allowedOrigins(),
        }),
      );
      editor.onAny((event) => zone.run(() => this.flowEvent.emit(event)));
      this.editor.set(editor);
    });

    // Sent once the editor exists, and again whenever the input changes.
    effect(() => {
      const editor = this.editor();
      const document = this.document();
      if (editor && document) editor.loadFlow(document);
    });
    effect(() => {
      const editor = this.editor();
      const state = this.executionState();
      if (editor && state) editor.setExecutionState(state);
    });

    inject(DestroyRef).onDestroy(() => this.editor()?.destroy());
  }
}
