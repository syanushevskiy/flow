import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { resolve } from "node:path";

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      "@flow/core": resolve(__dirname, "../core/src"),
      "@flow/components": resolve(__dirname, "../components/src"),
      "@flow/editor": resolve(__dirname, "../editor/src"),
      "@flow/client": resolve(__dirname, "../client/src"),
    },
  },
});
