import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { resolve } from "node:path";

export default defineConfig({
  plugins: [tailwindcss(), react()],
  base: "/xsight-flow/",
  server: {
    port: 5773,
  },
  resolve: {
    alias: {
      "@flow/core": resolve(__dirname, "../../packages/core/src"),
      "@flow/api": resolve(__dirname, "../../packages/api/src"),
      "@flow/components": resolve(__dirname, "../../packages/components/src"),
      "@flow/editor": resolve(__dirname, "../../packages/editor/src"),
    },
  },
});
