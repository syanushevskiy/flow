// Angular 11: import this module wherever <app-flow-editor> is used.
import { NgModule } from "@angular/core";
import { FlowEditorComponent } from "./flow-editor.component";

@NgModule({
  declarations: [FlowEditorComponent],
  exports: [FlowEditorComponent],
})
export class FlowEditorModule {}
