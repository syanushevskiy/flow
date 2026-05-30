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
      className={`border-0 ${className ?? ""}`.trim()}
      // `style` is the consumer's passthrough prop, not a literal of ours.
      style={style}
      title="Flow Editor"
      {...rest}
    />
  );
}
