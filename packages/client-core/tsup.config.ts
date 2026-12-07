import { defineConfig } from "tsup";

/**
 * Built for the oldest host we support — an Angular 11 app:
 * - `target: "es2018"`: its webpack 4 cannot parse `?.` / `??` in
 *   `node_modules`, so the output is lowered below ES2020.
 * - ES modules (`index.mjs`, read through `module`) and CommonJS
 *   (`index.js`, `main`): webpack 4 ignores the `exports` field.
 * - `dts.resolve`: the protocol types from `flow.api` (and the JSON Schema
 *   types they use) are inlined, so the one `.d.ts` stands alone and a host
 *   installs nothing else.
 */
export default defineConfig({
  entry: ["src/index.ts"],
  format: ["esm", "cjs"],
  target: "es2018",
  dts: { resolve: true },
  clean: true,
  sourcemap: true,
});
