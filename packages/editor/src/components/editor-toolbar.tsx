import {
  MousePointer2,
  Hand,
  Undo2,
  Redo2,
  ZoomIn,
  ZoomOut,
  Maximize,
  Pencil,
  Save,
  X,
  PlusCircle,
} from "lucide-react";
import {
  Button,
  Separator,
  Tooltip,
  TooltipTrigger,
  TooltipContent,
  TooltipProvider,
  cn,
  surfaceVariants,
} from "@flow/components";
import { useEditorToolbar } from "../hooks/use-editor-toolbar";

function ToolbarButton({
  tooltip,
  onClick,
  disabled,
  children,
}: {
  tooltip: string;
  onClick: () => void;
  disabled?: boolean;
  children: React.ReactNode;
}) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          onClick={onClick}
          disabled={disabled}
          aria-label={tooltip}
        >
          {children}
        </Button>
      </TooltipTrigger>
      <TooltipContent>{tooltip}</TooltipContent>
    </Tooltip>
  );
}

export function EditorToolbar() {
  const {
    mode,
    setMode,
    undo,
    redo,
    canUndo,
    canRedo,
    zoomIn,
    zoomOut,
    fitView,
    isEditMode,
    enterEditMode,
    cancelEditMode,
    saveAndSendEvent,
    addNode,
  } = useEditorToolbar();

  return (
    <TooltipProvider>
      <div
        role="toolbar"
        aria-orientation="horizontal"
        className={cn(
          surfaceVariants({ elevation: "flat", padding: "sm" }),
          "flex items-center gap-1 border-b",
        )}
      >
        <ToolbarButton tooltip="Select" onClick={() => setMode("select")}>
          <MousePointer2
            className={cn("h-4 w-4", mode === "select" && "text-primary")}
          />
        </ToolbarButton>
        <ToolbarButton tooltip="Pan" onClick={() => setMode("pan")}>
          <Hand className={cn("h-4 w-4", mode === "pan" && "text-primary")} />
        </ToolbarButton>
        <Separator orientation="vertical" className="mx-1 h-6" />
        <ToolbarButton tooltip="Undo" onClick={undo} disabled={!canUndo}>
          <Undo2 className="h-4 w-4" />
        </ToolbarButton>
        <ToolbarButton tooltip="Redo" onClick={redo} disabled={!canRedo}>
          <Redo2 className="h-4 w-4" />
        </ToolbarButton>
        <Separator orientation="vertical" className="mx-1 h-6" />
        <ToolbarButton tooltip="Zoom in" onClick={zoomIn}>
          <ZoomIn className="h-4 w-4" />
        </ToolbarButton>
        <ToolbarButton tooltip="Zoom out" onClick={zoomOut}>
          <ZoomOut className="h-4 w-4" />
        </ToolbarButton>
        <ToolbarButton tooltip="Fit view" onClick={fitView}>
          <Maximize className="h-4 w-4" />
        </ToolbarButton>
        <Separator orientation="vertical" className="mx-1 h-6" />
        {isEditMode ? (
          <>
            <ToolbarButton tooltip="Add node" onClick={addNode}>
              <PlusCircle className="h-4 w-4" />
            </ToolbarButton>
            <div className="ml-auto flex items-center gap-1">
              <Button
                variant="outline"
                size="sm"
                onClick={cancelEditMode}
                aria-label="Cancel"
              >
                <X className="mr-1 h-4 w-4" />
                Cancel
              </Button>
              <Button
                variant="default"
                size="sm"
                onClick={saveAndSendEvent}
                aria-label="Save"
              >
                <Save className="mr-1 h-4 w-4" />
                Save
              </Button>
            </div>
          </>
        ) : (
          <ToolbarButton tooltip="Edit mode" onClick={enterEditMode}>
            <Pencil className="h-4 w-4" />
          </ToolbarButton>
        )}
      </div>
    </TooltipProvider>
  );
}
