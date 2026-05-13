import { useCallback, useState } from "react";
import { useSnapshot } from "valtio";
import { flowState, getIsDirty } from "../stores/flow.store";
import { toolState } from "../stores/tool.store";
import { discardAllChanges } from "../stores/actions/discard-all-changes.action";

/**
 * Drives the "Discard changes" toolbar action: tracks whether the flow
 * has diverged from the originally loaded state, owns the confirmation
 * dialog's open state, and performs the restore on confirm.
 *
 * On confirm calls {@link discardAllChanges}, which reverts both the
 * graph data and the layout (direction + spacing) to their initial
 * snapshots. The pre-mutation `getIsDirty` re-check makes the action a
 * no-op if the user undid every change while the dialog was open.
 */
export function useDiscardChanges() {
  const snap = useSnapshot(flowState);
  const toolSnap = useSnapshot(toolState);
  const [open, setOpen] = useState(false);

  const isDirty = getIsDirty(snap as typeof flowState);
  const hasPristine = snap.pristine !== null;
  const isEditMode = toolSnap.mode === "edit";

  const onConfirm = useCallback(() => {
    if (getIsDirty(flowState)) {
      discardAllChanges();
    }
    setOpen(false);
  }, []);

  return { isDirty, hasPristine, isEditMode, open, onOpenChange: setOpen, onConfirm };
}
