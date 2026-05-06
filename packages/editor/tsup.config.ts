import { defineConfig } from "tsup";

export default defineConfig({
  entry: ["src/index.ts"],
  format: ["esm"],
  dts: true,
  clean: true,
  sourcemap: true,
  external: [
    "react",
    "react-dom",
    "com.db.tws.xsight.flow.core",
    "com.db.tws.xsight.flow.components",
    "com.db.tws.xsight.flow.api",
    "com.db.tws.xsight.flow.valtio-logger",
    "@xyflow/react",
    "valtio",
    "zod",
    "lucide-react",
  ],
});
