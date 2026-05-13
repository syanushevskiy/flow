import { cn, surfaceVariants } from "com.db.tws.xsight.flow.components";

export const sectionContainer = surfaceVariants({ elevation: "flat", padding: "md" });

export const inspectorPre = cn(
  "mt-1 max-h-32 overflow-auto rounded-md border bg-muted p-2 text-[11px] text-foreground",
  "whitespace-pre-wrap break-words font-mono",
);
