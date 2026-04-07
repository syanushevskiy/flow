import { ChevronDown, ChevronUp } from "lucide-react";
import {
  Button,
  cn,
  surfaceVariants,
  stackVariants,
  headingVariants,
} from "@flow/components";
import { useEditorSidebar } from "../hooks/use-editor-sidebar";

export function EditorSidebar() {
  const { selectedNode, expandedPanels, togglePanel } = useEditorSidebar();
  const isPropertiesOpen = expandedPanels.includes("properties");

  return (
    <aside className="w-64 border-l bg-background overflow-y-auto">
      <div className={cn(surfaceVariants({ elevation: "low", padding: "md" }), "border-b")}>
        <div
          className={cn(
            stackVariants({ direction: "row", justify: "between", align: "center" }),
          )}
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
              <div className="text-sm">
                <p className="font-medium">{String(selectedNode.data.label ?? selectedNode.id)}</p>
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
