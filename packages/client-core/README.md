# com.db.tws.xsight.flow.client-core

Framework-agnostic host SDK for embedding the Flow editor: one function, `createFlowEditor`, with typed events. Built for every host we support — a legacy **Angular 11** app, **current Angular**, React or a plain page — from the same package.

- No runtime dependencies, no RxJS, no React.
- ES2018 JavaScript (ES modules + CommonJS), so webpack 4 — Angular 11's bundler — can read it.
- One self-contained `.d.ts` that TypeScript 4.1 — Angular 11's compiler — can read. The protocol types (`FlowDocument`, `FlowEvent`, …) are included; nothing else to install.

## Install

```bash
npm install com.db.tws.xsight.flow.client-core
```

## Usage

```ts
import { createFlowEditor } from "com.db.tws.xsight.flow.client-core";

const editor = createFlowEditor({
  container: document.getElementById("flow-editor")!, // the <iframe> is created inside and fills it
  src: "https://cdn.example.com/xsight-flow/",
  allowedOrigins: ["https://cdn.example.com"], // required; an empty list trusts nobody
});

editor.loadFlow({ data: { nodes, edges } }); // held until the editor is ready, then sent
editor.setExecutionState(state); // live run state, painted over the flow

const stop = editor.on("NODE_UPDATED", (payload) => save(payload.node, payload.changes));
editor.onAny((event) => console.log(event.type));

await editor.ready; // resolves with { version } once the editor listens
stop();
editor.destroy(); // removes the iframe and the message listener
```

| Call                        | What it does                                                                                                                                            |
| --------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `createFlowEditor(options)` | Creates the iframe in `container` and starts listening. Throws when `container` or `src` is missing, or the origin of `src` is not in `allowedOrigins`. |
| `ready`                     | Resolves with `{ version }` on the editor's `FLOW_LOADED`; rejects if `destroy()` comes first.                                                          |
| `loadFlow(document)`        | Sends `FLOW_DATA`. Before the editor is ready only the latest call is kept.                                                                             |
| `setExecutionState(state)`  | Sends `EXECUTION_STATE`. Before the editor is ready only the latest call is kept, sent after the flow.                                                  |
| `on(type, handler)`         | Calls `handler` with the payload of each `type` event, typed by event. Returns an unsubscribe function.                                                 |
| `onAny(handler)`            | Calls `handler` with every event (`FlowEvent`, a union you can `switch` on). Returns an unsubscribe function.                                           |
| `destroy()`                 | Removes the iframe, stops listening, drops later sends. Safe to call twice.                                                                             |
| `iframe`                    | The `<iframe>` element, for styling.                                                                                                                    |

Messages are sent only to the origin of `src`, and events are accepted only from that iframe and from an allowed origin. `allowedOrigins: ["*"]` turns both checks off — for local development only.

When the editor's iframe reloads, it sends `FLOW_LOADED` again; call `loadFlow` again from an `on("FLOW_LOADED", …)` handler if your page allows reloads.

## Angular

Copy one component into your app — it is app code, compiled by your own Angular compiler, so it works whatever Angular version you are on:

| Your app                             | Files                                                | Style                                                                   |
| ------------------------------------ | ---------------------------------------------------- | ----------------------------------------------------------------------- |
| Angular 11 (up to 18 with NgModules) | [`examples/angular-11`](examples/angular-11)         | `@Input` / `@Output`, `ngOnChanges`, an NgModule                        |
| Current Angular (written for 22)     | [`examples/angular-latest`](examples/angular-latest) | standalone, `input()` / `output()` signals, `afterNextRender`, `effect` |

Each folder has the component (`flow-editor.component.ts`) and a page that uses it (`flow-page.component.ts`). Both create the editor outside Angular's zone, so pan and zoom events do not run change detection on every frame. The Angular 11 component also compiles unchanged on Angular 19+, imported as a standalone component.

```html
<app-flow-editor
  [src]="editorUrl"
  [allowedOrigins]="['https://cdn.example.com']"
  [document]="flowDocument"
  (flowEvent)="onFlowEvent($event)"
></app-flow-editor>
```

## Compatibility checks

- `pnpm build` runs `scripts/legacy-dts.mjs`, which rewrites the one export form TypeScript 4.1 cannot read and fails the build on any newer syntax in the declarations.
- Verified by hand for 0.0.1: the Angular 11 examples compile with TypeScript 4.1.6 and Angular 11.2.14's `ngc` (full template type checking); the current examples with TypeScript 6.0.3 and Angular 22.3.2's `ngc` (`strictTemplates`); the built JavaScript parses with acorn 6.4, webpack 4's parser.

## Related packages

- `com.db.tws.xsight.flow.api` — the protocol types (already included here)
- `com.db.tws.xsight.flow.client` — the React SDK
