import { useCallback, useContext } from "react";
import { FlowContext } from "../FlowContext";

function getDefaultSrc(): string {
  if (typeof window === "undefined") return "/xsight-flow/";
  if (window.location.href.includes("flow=local")) {
    return "http://localhost:5773/xsight-flow/";
  }
  return "/xsight-flow/";
}

export function useFlowEditor(src?: string) {
  const context = useContext(FlowContext);
  if (!context) {
    throw new Error("FlowEditor must be used within a FlowProvider");
  }

  const resolvedSrc = src ?? getDefaultSrc();

  const refCallback = useCallback(
    (el: HTMLIFrameElement | null) => {
      (context.iframeRef as React.MutableRefObject<HTMLIFrameElement | null>).current = el;
    },
    [context.iframeRef],
  );

  return { resolvedSrc, refCallback };
}
