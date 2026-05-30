import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { initFlowLogger } from "com.db.tws.xsight.flow.editor";
import { setElkWorkerFactory } from "com.db.tws.xsight.flow.core";
import ElkWorker from "elkjs/lib/elk-worker.min.js?worker";
import { App } from "./App";
import "./index.css";

initFlowLogger();
// Run ELK layout off the main thread. The worker asset is bundler-specific
// (Vite `?worker`), so it's wired here in the app, not in the `core` library.
setElkWorkerFactory(() => new ElkWorker());

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
