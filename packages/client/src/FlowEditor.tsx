import type { IframeHTMLAttributes } from "react";
import { useFlowEditor } from "./hooks/use-flow-editor";

export interface FlowEditorProps extends Omit<IframeHTMLAttributes<HTMLIFrameElement>, "src"> {
  /** URL of the flow editor iframe app. Defaults to /xsight-flow/ or localhost:5773 with flow=local. */
  src?: string;
}

export function FlowEditor({ src, className, style, ...rest }: FlowEditorProps) {
  const { resolvedSrc, refCallback } = useFlowEditor(src);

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
