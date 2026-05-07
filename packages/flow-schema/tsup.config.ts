import { defineConfig } from "tsup";

export default defineConfig({
  entry: ["src/index.ts"],
  format: ["esm"],
  dts: true,
  clean: true,
  sourcemap: true,
  external: ["com.db.tws.xsight.flow.core", "com.db.tws.xsight.flow.api", "zod"],
});
