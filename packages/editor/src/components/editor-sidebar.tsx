import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
} from "com.db.tws.xsight.flow.components";
import { useEditorSidebar } from "../hooks/use-editor-sidebar";
import { PropertiesForm, EdgePropertiesForm } from "./properties-form";

/**
 * The Properties panel, presented as a bottom drawer (shadcn `Sheet`,
 * Ant-Drawer style): hidden by default, slides up from the bottom when a node
 * or edge is selected, and closes on click-outside / Esc (which clears the
 * selection). Its height grows with the number of properties (content-driven),
 * capped so the canvas stays visible. Shown in both edit and display mode —
 * the form is read-only in display mode.
 */
export function EditorSidebar() {
  const { selectedNode, selectedEdge, mode, clearSelection } = useEditorSidebar();
  const formMode = mode === "edit" ? "edit" : "display";
  const open = !!(selectedNode || selectedEdge);

  return (
    <Sheet
      // Non-modal: a Properties panel must not lock the canvas. A modal sheet
      // renders a full-screen scrim that intercepts every click, so you could
      // no longer select another node, open a node's action menu, or use the
      // toolbar while the drawer was open. Non-modal + `overlay={false}` keeps
      // the canvas live; Esc and click-outside still close it (Radix fires
      // onInteractOutside regardless of `modal`).
      modal={false}
      open={open}
      onOpenChange={(next) => {
        if (!next) clearSelection();
      }}
    >
      <SheetContent
        side="bottom"
        overlay={false}
        // Height follows the content (number of property rows); capped at 85vh
        // so a node with many fields still leaves the canvas visible. A flex
        // column with `overflow-hidden` keeps the drawer itself from scrolling —
        // only the property-row region inside the form scrolls, so the Save
        // footer stays pinned and visible however many rows there are.
        className="flex max-h-[85vh] flex-col overflow-hidden"
      >
        <div className="mx-auto flex min-h-0 w-full max-w-3xl flex-1 flex-col">
          <SheetHeader className="shrink-0">
            <SheetTitle>Properties</SheetTitle>
            <SheetDescription className="sr-only">
              Properties of the selected {selectedNode ? "node" : "edge"}.
            </SheetDescription>
          </SheetHeader>
          <div className="mt-4 flex min-h-0 flex-1 flex-col">
            {selectedNode ? (
              <PropertiesForm node={selectedNode} mode={formMode} onSaved={clearSelection} />
            ) : selectedEdge ? (
              <EdgePropertiesForm edge={selectedEdge} mode={formMode} onSaved={clearSelection} />
            ) : null}
          </div>
        </div>
      </SheetContent>
    </Sheet>
  );
}
