---
"com.db.tws.xsight.flow.client-core": minor
"com.db.tws.xsight.flow.api": minor
---

New package `com.db.tws.xsight.flow.client-core`: a framework-agnostic host SDK for embedding the Flow editor, usable from a legacy Angular 11 app and from current Angular alike.

- `createFlowEditor({ container, src, allowedOrigins })` creates the editor's iframe and returns a handle: `ready`, `loadFlow`, `setExecutionState`, `on` (typed per event), `onAny`, `destroy`.
- Flows and execution state sent before the editor is ready are held (latest of each) and delivered once it is.
- Messages go only to the origin of `src`; events are accepted only from that iframe and an allowed origin.
- No runtime dependencies; ES2018 output (ES modules + CommonJS) and a self-contained `.d.ts` readable by TypeScript 4.1.
- Angular component examples for Angular 11 and current Angular in `examples/`.

`api`: `NodeForm` now uses plain JSON Schema types (`NodeFormSchema`, `NodeFormUiSchema`) instead of `@rjsf/utils`, so hosts no longer need React's types to compile. `RJSFSchema` values still fit `NodeForm.schema`. The `@rjsf/utils` peer dependency is gone; `@types/json-schema` replaces it.
