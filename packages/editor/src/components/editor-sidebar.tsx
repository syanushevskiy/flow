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
  const isEditing = mode === "edit" && selectedNode !== null;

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
            {isEditing ? (
              <PropertiesForm node={selectedNode} />
            ) : selectedNode ? (
              <div className="text-sm">
                <p className="font-medium">{selectedNode.title || selectedNode.id}</p>
                <p className="text-muted-foreground">Type: {selectedNode.type}</p>
              </div>
            ) : (
              <p className="text-sm text-muted-foreground">Select a node to edit</p>
            )}
          </div>
        )}
      </div>
    </aside>
  );
}
