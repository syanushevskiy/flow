import { ChevronDown, ChevronUp } from "lucide-react";
import {
  Button,
  cn,
  surfaceVariants,
  stackVariants,
  headingVariants,
} from "com.db.tws.xsight.flow.components";
import { useEditorSidebar } from "../hooks/use-editor-sidebar";
import { PropertiesForm } from "./properties-form";

export function EditorSidebar() {
  const { selectedNode, isPropertiesOpen, mode, togglePanel } = useEditorSidebar();
  const formMode = mode === "edit" ? "edit" : "display";

  return (
    <aside className="w-72 border-l bg-background overflow-y-auto">
      <div className={cn(surfaceVariants({ elevation: "low", padding: "md" }), "border-b")}>
        <div
          className={cn(stackVariants({ direction: "row", justify: "between", align: "center" }))}
        >
          <h3 className={headingVariants({ level: "h4" })}>Properties</h3>
          <Button variant="ghost" size="icon" onClick={() => togglePanel("properties")}>
            {isPropertiesOpen ? (
              <ChevronUp className="h-4 w-4" />
            ) : (
              <ChevronDown className="h-4 w-4" />
            )}
          </Button>
        </div>
        {isPropertiesOpen && (
          <div className={cn(stackVariants({ direction: "col", gap: "md" }), "mt-4")}>
            {selectedNode ? (
              <PropertiesForm node={selectedNode} mode={formMode} />
            ) : (
              <p className="text-sm text-muted-foreground">Select a node to view its properties</p>
            )}
          </div>
        )}
      </div>
    </aside>
  );
}
