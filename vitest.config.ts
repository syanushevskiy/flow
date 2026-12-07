import { defineConfig } from "vitest/config";
import { resolve } from "node:path";

export default defineConfig({
  test: {
    globals: true,
    environment: "jsdom",
    // Resolved against this config file, not the cwd — a bare "./" path
    // breaks any vitest invocation whose cwd is a package directory
    // (e.g. `pnpm --filter <pkg> test`), which resolves the setup file
    // against the package and fails with "Failed to load url".
    setupFiles: [resolve(__dirname, "vitest.setup.ts")],
    exclude: ["**/node_modules/**", "**/dist/**", "**/.features-gen/**", "**/e2e/**"],
    coverage: {
      provider: "v8",
      include: ["packages/*/src/**/*.{ts,tsx}"],
      exclude: [
        "**/node_modules/**",
        "**/dist/**",
        "**/.features-gen/**",
        "**/*.stories.tsx",
        "**/*.config.{ts,js}",
        "**/*.test.{ts,tsx}",
        "**/__tests__/**",
        "**/index.ts",
        "**/types.ts",
        "**/*.types.ts",
        "apps/**",
        "e2e/**",
        "packages/api/**",
        "packages/playground/**",
        "packages/flow-data-examples/**",
      ],
      thresholds: {
        statements: 95,
        branches: 95,
        functions: 95,
        lines: 95,
      },
    },
  },
  resolve: {
    alias: {
      "com.db.tws.xsight.flow.core": resolve(__dirname, "packages/core/src"),
      "com.db.tws.xsight.flow.api": resolve(__dirname, "packages/api/src"),
      "com.db.tws.xsight.flow.components": resolve(__dirname, "packages/components/src"),
      "com.db.tws.xsight.flow.client-core": resolve(__dirname, "packages/client-core/src"),
      "com.db.tws.xsight.flow.client": resolve(__dirname, "packages/client/src"),
      "com.db.tws.xsight.flow.editor": resolve(__dirname, "packages/editor/src"),
      "com.db.tws.xsight.flow.fetch": resolve(__dirname, "packages/flow-fetch/src"),
      "com.db.tws.xsight.flow.schema": resolve(__dirname, "packages/flow-schema/src"),
      "com.db.tws.xsight.flow.data-examples": resolve(__dirname, "packages/flow-data-examples/src"),
      "com.db.tws.xsight.flow.valtio-logger/plugin": resolve(
        __dirname,
        "packages/valtio-logger/src/plugin",
      ),
      "com.db.tws.xsight.flow.valtio-logger": resolve(__dirname, "packages/valtio-logger/src"),
    },
  },
});
