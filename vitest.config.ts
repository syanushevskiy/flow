import { defineConfig } from "vitest/config";
import { resolve } from "node:path";

export default defineConfig({
  test: {
    globals: true,
    environment: "jsdom",
    setupFiles: ["./vitest.setup.ts"],
    exclude: ["**/node_modules/**", "**/dist/**", "**/.features-gen/**", "**/e2e/**"],
    coverage: {
      provider: "v8",
      thresholds: {
        statements: 80,
        branches: 80,
        functions: 80,
        lines: 80,
      },
    },
  },
  resolve: {
    alias: {
      "com.db.tws.xsight.flow.core": resolve(__dirname, "packages/core/src"),
      "com.db.tws.xsight.flow.api": resolve(__dirname, "packages/api/src"),
      "com.db.tws.xsight.flow.components": resolve(__dirname, "packages/components/src"),
      "com.db.tws.xsight.flow.client": resolve(__dirname, "packages/client/src"),
      "com.db.tws.xsight.flow.editor": resolve(__dirname, "packages/editor/src"),
    },
  },
});
