# valtio-logger

Redux-logger-style console logger for [valtio](https://valtio.dev) proxy stores. Groups prev state → ops → next state per batched change, with opt-in human-readable diff, colour styling, predicates, transformers, and runtime toggling via `localStorage`.

## Two entry points

- **`valtio-logger`** — generic, subscribe-based. Works with any existing valtio proxy.
- **`valtio-logger/plugin`** — [`valtio-plugin`](https://github.com/valtiojs/valtio-plugin) adapter. Useful when you are already using `valtio-plugin` and want to register the logger alongside other plugins. Preserves Redux-style batching via a microtask buffer.

## Install

```bash
pnpm add valtio-logger
```

For the plugin adapter, also install `valtio-plugin`:

```bash
pnpm add valtio-plugin
```

## Quick start — subscribe-based

```ts
import { proxy } from "valtio";
import { createLogger } from "valtio-logger";

const toolState = proxy({ tool: "select", mode: "read" });
const selectionState = proxy({ selectedNodeId: null as string | null });

const logger = createLogger({
  stores: { toolState, selectionState },
  localStorageKey: "my-app-logger",
  diff: true,
});

logger.init(); // reads localStorage flags + subscribes
logger.expose("appLogger"); // installs window.appLogger for console use
```

From the browser console:

```js
appLogger.on(); // enable all
appLogger.on("toolState"); // enable one
appLogger.off();
appLogger.configure({ diff: true });
appLogger.status();
```

Or set the `localStorage` keys directly:

```js
localStorage.setItem("my-app-logger:all", "on");
localStorage.setItem("my-app-logger:toolState", "on");
```

## Quick start — valtio-plugin adapter

```ts
import { proxy } from "valtio-plugin";
import { createLogger } from "valtio-logger";
import { createLoggerPlugin } from "valtio-logger/plugin";

const logger = createLogger({
  stores: {}, // stores are registered after creation
  localStorageKey: "my-app-logger",
});

const plugin = createLoggerPlugin({ logger });
proxy.use(plugin);

export const toolState = proxy({ tool: "select" });
logger.register("toolState", toolState);

logger.init();
```

## Options (Redux-logger parity)

All optional.

| Option             | Type                                   | Default      | Notes                                                 |
| ------------------ | -------------------------------------- | ------------ | ----------------------------------------------------- |
| `level`            | `"log" \| "info" \| "warn" \| "error"` | `"log"`      | Console method for the state/ops lines                |
| `timestamp`        | `boolean`                              | `true`       | Show `@ hh:mm:ss.SSS` in the header                   |
| `collapsed`        | `boolean \| (ctx) => boolean`          | `true`       | Collapse the group                                    |
| `predicate`        | `(ctx) => boolean`                     | `() => true` | Filter which entries log                              |
| `colors`           | `Partial<LoggerColors>`                | built-ins    | Override any colour                                   |
| `logger`           | `ConsoleLike`                          | `console`    | Inject a custom console                               |
| `logErrors`        | `boolean`                              | `true`       | Catch render errors, show in red                      |
| `diff`             | `boolean`                              | `false`      | Human-readable + / − / ~ diff block                   |
| `diffPredicate`    | `(ctx) => boolean`                     | `() => true` | Filter when diff renders                              |
| `stateTransformer` | `(state, name) => unknown`             | identity     | Reshape prev/next before logging                      |
| `opsTransformer`   | `(ops, name) => unknown`               | identity     | Reshape ops before logging                            |
| `errorTransformer` | `(err) => unknown`                     | identity     | Reshape render errors                                 |
| `titleFormatter`   | `(ctx) => string \| null`              | `null`       | Replace the header; return `null` to keep the default |

## Output

```
▾ store toolState @ 12:34:56.789 SET tool
    prev state  { tool: "select", mode: "read" }
    ops         [{ op: "set", path: "tool", from: "select", to: "pan" }]
    next state  { tool: "pan",    mode: "read" }
    ▾ diff                           (only when diff: true)
        ~ tool    "select" → "pan"
```

## Status

Early. API may change before 1.0.

## License

MIT
