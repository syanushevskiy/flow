import { defineConfig } from "vitest/config";
import { resolve } from "node:path";

export default defineConfig({
  test: {
    globals: true,
    environment: "jsdom",
    setupFiles: ["./vitest.setup.ts"],
    exclude: [
      "**/node_modules/**",
      "**/dist/**",
      "**/.features-gen/**",
      "**/e2e/**",
    ],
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
      "@flow/core": resolve(__dirname, "packages/core/src"),
      "@flow/api": resolve(__dirname, "packages/api/src"),
      "@flow/components": resolve(__dirname, "packages/components/src"),
      "@flow/client": resolve(__dirname, "packages/client/src"),
      "@flow/editor": resolve(__dirname, "packages/editor/src"),
    },
  },
});
