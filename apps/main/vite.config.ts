import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { resolve } from "node:path";

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      "@flow/core": resolve(__dirname, "../../packages/core/src"),
      "@flow/api": resolve(__dirname, "../../packages/api/src"),
      "@flow/components": resolve(__dirname, "../../packages/components/src"),
      "@flow/client": resolve(__dirname, "../../packages/client/src"),
      "@flow/editor": resolve(__dirname, "../../packages/editor/src"),
    },
  },
});
