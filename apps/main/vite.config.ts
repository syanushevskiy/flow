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
      "com.db.tws.xsight.flow.core": resolve(__dirname, "../../packages/core/src"),
      "com.db.tws.xsight.flow.api": resolve(__dirname, "../../packages/api/src"),
      "com.db.tws.xsight.flow.components": resolve(__dirname, "../../packages/components/src"),
      "com.db.tws.xsight.flow.editor": resolve(__dirname, "../../packages/editor/src"),
    },
  },
});
