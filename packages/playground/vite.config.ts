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
      "com.db.tws.xsight.flow.core": resolve(__dirname, "../core/src"),
      "com.db.tws.xsight.flow.api": resolve(__dirname, "../api/src"),
      "com.db.tws.xsight.flow.client": resolve(__dirname, "../client/src"),
      "com.db.tws.xsight.flow.data-examples": resolve(__dirname, "../flow-data-examples/src"),
    },
  },
});
