import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { resolve } from "node:path";

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5774,
  },
  resolve: {
    alias: {
      "@flow/core": resolve(__dirname, "../core/src"),
      "@flow/api": resolve(__dirname, "../api/src"),
      "@flow/client": resolve(__dirname, "../client/src"),
      "@flow/flow-data-examples": resolve(__dirname, "../flow-data-examples/src"),
    },
  },
});
