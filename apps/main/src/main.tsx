import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { initFlowLogger } from "com.db.tws.xsight.flow.editor";
import { App } from "./App";
import "./index.css";

initFlowLogger();

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
