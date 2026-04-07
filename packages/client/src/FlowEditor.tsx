import { useContext, useCallback, type IframeHTMLAttributes } from "react";
import { FlowContext } from "./FlowContext";

export interface FlowEditorProps extends Omit<IframeHTMLAttributes<HTMLIFrameElement>, "src"> {
  /** URL of the flow editor iframe app. Defaults to /xsight-flow/ or localhost:5773 with flow=local. */
  src?: string;
}

function getDefaultSrc(): string {
  if (typeof window === "undefined") return "/xsight-flow/";
  if (window.location.href.includes("flow=local")) {
    return "http://localhost:5773/xsight-flow/";
  }
  return "/xsight-flow/";
}

export function FlowEditor({ src, className, style, ...rest }: FlowEditorProps) {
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

  return (
    <iframe
      ref={refCallback}
      src={resolvedSrc}
      className={className}
      style={{ border: "none", ...style }}
      title="Flow Editor"
      {...rest}
    />
  );
}
