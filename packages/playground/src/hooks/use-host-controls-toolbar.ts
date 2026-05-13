import { useCallback, useState } from "react";

/** Collapse/expand state for the host-side controls row above the FlowEditor. */
export function useHostControlsToolbar() {
  const [isOpen, setIsOpen] = useState(true);
  const onToggle = useCallback(() => setIsOpen((v) => !v), []);
  return { isOpen, onToggle };
}
