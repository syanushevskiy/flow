import { useCallback, useState } from "react";
import { useSnapshot } from "valtio";
import { flowState, getIsDirty, restorePristine } from "../stores/flow.store";
import { toolState } from "../stores/tool.store";

/**
 * Drives the "Discard changes" toolbar action: tracks whether the flow
 * has diverged from the originally loaded state, owns the confirmation
 * dialog's open state, and performs the restore on confirm.
 *
 * The `onConfirm` re-reads `getIsDirty(flowState)` before mutating — if
 * the user undid every change while the dialog was open, the restore is a
 * no-op rather than a wasted state shuffle.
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
      restorePristine();
    }
    setOpen(false);
  }, []);

  return { isDirty, hasPristine, isEditMode, open, onOpenChange: setOpen, onConfirm };
}
