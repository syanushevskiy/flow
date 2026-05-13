import {
  MousePointer2,
  Hand,
  Undo2,
  Redo2,
  RotateCcw,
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
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  Separator,
  Tooltip,
  TooltipTrigger,
  TooltipContent,
  TooltipProvider,
  cn,
  surfaceVariants,
} from "com.db.tws.xsight.flow.components";
import { useEditorToolbar } from "../hooks/use-editor-toolbar";
import { useDiscardChanges } from "../hooks/use-discard-changes";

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
    tool,
    setTool,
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
  const discard = useDiscardChanges();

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
        <ToolbarButton tooltip="Select" onClick={() => setTool("select")}>
          <MousePointer2 className={cn("h-4 w-4", tool === "select" && "text-primary")} />
        </ToolbarButton>
        <ToolbarButton tooltip="Pan" onClick={() => setTool("pan")}>
          <Hand className={cn("h-4 w-4", tool === "pan" && "text-primary")} />
        </ToolbarButton>
        <Separator orientation="vertical" className="mx-1 h-6" />
        <ToolbarButton tooltip="Undo" onClick={undo} disabled={!canUndo}>
          <Undo2 className="h-4 w-4" />
        </ToolbarButton>
        <ToolbarButton tooltip="Redo" onClick={redo} disabled={!canRedo}>
          <Redo2 className="h-4 w-4" />
        </ToolbarButton>
        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              variant="ghost"
              size="icon"
              onClick={() => discard.onOpenChange(true)}
              disabled={!discard.isDirty}
              aria-label="Discard changes"
              className="relative"
            >
              <RotateCcw className="h-4 w-4" />
              {discard.isDirty && (
                <span
                  aria-hidden="true"
                  data-testid="discard-dirty-dot"
                  className="absolute right-1.5 top-1.5 h-1.5 w-1.5 rounded-full bg-destructive"
                />
              )}
            </Button>
          </TooltipTrigger>
          <TooltipContent>Discard changes</TooltipContent>
        </Tooltip>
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
              <Button variant="outline" size="sm" onClick={cancelEditMode} aria-label="Cancel">
                <X className="mr-1 h-4 w-4" />
                Cancel
              </Button>
              <Button variant="default" size="sm" onClick={saveAndSendEvent} aria-label="Save">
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
      <Dialog open={discard.open} onOpenChange={discard.onOpenChange}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Discard all changes?</DialogTitle>
            <DialogDescription>
              The flow will be restored to its originally loaded state. Any changes since the flow
              was loaded — node edits, moves, additions, deletions — will be permanently lost. This
              action cannot be undone.
            </DialogDescription>
            {discard.isEditMode && discard.isDirty && (
              <DialogDescription
                data-testid="discard-edit-mode-warning"
                className="text-destructive"
              >
                You are in edit mode with unsaved work. Use Save first if you want to keep these
                changes.
              </DialogDescription>
            )}
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => discard.onOpenChange(false)}>
              Keep editing
            </Button>
            <Button variant="destructive" onClick={discard.onConfirm}>
              Discard changes
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </TooltipProvider>
  );
}
