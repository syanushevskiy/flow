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
  type LucideIcon,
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

interface ToolbarButtonProps {
  label: string;
  Icon: LucideIcon;
  onClick: () => void;
  disabled?: boolean;
  /** Adds primary-coloured icon when true (used for active tools). */
  active?: boolean;
  /** Optional override for the tooltip (defaults to `label`). */
  tooltip?: string;
  /** Optional badge rendered absolute over the top-right of the button (e.g. dirty dot). */
  badge?: React.ReactNode;
}

function ToolbarButton({
  label,
  Icon,
  onClick,
  disabled,
  active,
  tooltip,
  badge,
}: ToolbarButtonProps) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Button
          variant="ghost"
          size="sm"
          onClick={onClick}
          disabled={disabled}
          aria-label={label}
          className="relative gap-1.5"
        >
          <Icon className={cn("h-4 w-4", active && "text-primary")} />
          <span>{label}</span>
          {badge}
        </Button>
      </TooltipTrigger>
      <TooltipContent>{tooltip ?? label}</TooltipContent>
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
        <ToolbarButton
          label="Select"
          Icon={MousePointer2}
          onClick={() => setTool("select")}
          active={tool === "select"}
        />
        <ToolbarButton
          label="Pan"
          Icon={Hand}
          onClick={() => setTool("pan")}
          active={tool === "pan"}
        />
        <Separator orientation="vertical" className="mx-1 h-6" />
        <ToolbarButton label="Undo" Icon={Undo2} onClick={undo} disabled={!canUndo} />
        <ToolbarButton label="Redo" Icon={Redo2} onClick={redo} disabled={!canRedo} />
        <ToolbarButton
          label="Discard changes"
          Icon={RotateCcw}
          onClick={() => discard.onOpenChange(true)}
          disabled={!discard.isDirty}
          badge={
            discard.isDirty ? (
              <span
                aria-hidden="true"
                data-testid="discard-dirty-dot"
                className="absolute right-1.5 top-1.5 h-1.5 w-1.5 rounded-full bg-destructive"
              />
            ) : null
          }
        />
        <Separator orientation="vertical" className="mx-1 h-6" />
        <ToolbarButton label="Zoom in" Icon={ZoomIn} onClick={zoomIn} />
        <ToolbarButton label="Zoom out" Icon={ZoomOut} onClick={zoomOut} />
        <ToolbarButton label="Fit view" Icon={Maximize} onClick={fitView} />
        <Separator orientation="vertical" className="mx-1 h-6" />
        {isEditMode ? (
          <>
            <ToolbarButton label="Add node" Icon={PlusCircle} onClick={addNode} />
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
          <ToolbarButton label="Edit mode" Icon={Pencil} onClick={enterEditMode} />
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
