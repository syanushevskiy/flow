import {
  RotateCcw,
  Pencil,
  Save,
  X,
  PlusCircle,
  MessageSquare,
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
  Tooltip,
  TooltipTrigger,
  TooltipContent,
  TooltipProvider,
  cn,
  surfaceVariants,
} from "com.db.tws.xsight.flow.components";
import { useEditorToolbar } from "../hooks/use-editor-toolbar";
import { useDiscardChanges } from "../hooks/use-discard-changes";
import { useAppendixToggle } from "../hooks/use-appendix-toggle";

interface ToolbarButtonProps {
  label: string;
  Icon: LucideIcon;
  onClick: () => void;
  disabled?: boolean;
  tooltip?: string;
  badge?: React.ReactNode;
  active?: boolean;
}

function ToolbarButton({
  label,
  Icon,
  onClick,
  disabled,
  tooltip,
  badge,
  active,
}: ToolbarButtonProps) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Button
          variant={active ? "default" : "ghost"}
          size="sm"
          onClick={onClick}
          disabled={disabled}
          aria-label={label}
          aria-pressed={active}
          className="relative gap-1.5"
        >
          <Icon className="h-4 w-4" />
          <span>{label}</span>
          {badge}
        </Button>
      </TooltipTrigger>
      <TooltipContent>{tooltip ?? label}</TooltipContent>
    </Tooltip>
  );
}

export function EditorToolbar() {
  const { isEditMode, enterEditMode, cancelEditMode, saveAndSendEvent, addNode } =
    useEditorToolbar();
  const discard = useDiscardChanges();
  const appendix = useAppendixToggle();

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
        <ToolbarButton
          label="Appendix"
          Icon={MessageSquare}
          onClick={appendix.onToggle}
          active={appendix.enabled}
          tooltip={appendix.enabled ? "Hide node appendix" : "Show node appendix"}
        />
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
