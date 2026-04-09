import { X } from "lucide-react";
import { FOLD_SIZE } from "./node-constants";

/** Props for the decorative folded corner and close button. */
export interface NodeFoldProps {
  /** Called when the close button is clicked. Safe to omit. */
  onClose?: () => void;
  /** Size of the fold triangle in pixels. Defaults to `FOLD_SIZE` (32). */
  foldSize?: number;
}

/** Decorative folded-corner triangle with an overlaid close button. */
export function NodeFold({ onClose, foldSize = FOLD_SIZE }: NodeFoldProps) {
  return (
    <>
      <svg
        className="absolute top-0 right-0 pointer-events-none"
        width={foldSize}
        height={foldSize}
        viewBox={`0 0 ${foldSize} ${foldSize}`}
      >
        <path
          d={`M0 0 L${foldSize} ${foldSize} L${foldSize} 0 Z`}
          className="fill-muted stroke-border"
          strokeWidth="1"
        />
      </svg>
      <button
        type="button"
        onClick={onClose}
        className="nodrag absolute top-0.5 right-0.5 flex h-4 w-4 items-center justify-center text-muted-foreground hover:text-foreground transition-colors"
        aria-label="Close node"
      >
        <X className="h-2.5 w-2.5" />
      </button>
    </>
  );
}
