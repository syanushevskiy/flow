import { useEditor } from "./use-editor";
import { useInternalFlow } from "./use-flow";
import { useHistory } from "./use-history";

export function useEditorToolbar() {
  const { mode, setMode } = useEditor();
  const { setViewport, viewport } = useInternalFlow();
  const { canUndo, canRedo, undo, redo } = useHistory();

  return {
    mode,
    setMode,
    undo,
    redo,
    canUndo,
    canRedo,
    zoomIn: () => setViewport({ ...viewport, zoom: Math.min(viewport.zoom * 1.2, 3) }),
    zoomOut: () => setViewport({ ...viewport, zoom: Math.max(viewport.zoom / 1.2, 0.1) }),
    fitView: () => setViewport({ x: 0, y: 0, zoom: 1 }),
  };
}
