// Vendored from https://ui.reactflow.dev/registry/node-search.json
// Modifications:
//  - relative imports (./command, ./dialog) instead of @/ aliases
//  - search by `data.title` (project convention from the hoist-display-fields commit) — no `label` fallback
//  - extracted state/callbacks into useNodeSearch hook (guidelines: components contain hook calls + JSX only)
//  - co-located useNodeSearchDialog (Cmd+K trigger) here so the keyboard contract travels with the widget
//  - added sr-only DialogTitle so Radix Dialog meets WCAG AA accessible-name requirement
import { useCallback, useEffect, useState } from "react";
import { type BuiltInEdge, useReactFlow, type Node, type PanelProps } from "@xyflow/react";
import {
  Command,
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "./command";
import { DialogTitle } from "./dialog";

const getNodeTitle = (node: Node): string =>
  typeof (node.data as { title?: unknown })?.title === "string"
    ? (node.data as { title: string }).title
    : node.id;

const isCmdK = (e: KeyboardEvent): boolean =>
  (e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k";

const isEditableTarget = (target: EventTarget | null): boolean => {
  if (!(target instanceof HTMLElement)) return false;
  const tag = target.tagName;
  if (tag === "INPUT" || tag === "TEXTAREA") return true;
  return target.isContentEditable || target.getAttribute("contenteditable") === "true";
};

export interface NodeSearchProps extends Omit<PanelProps, "children"> {
  /** Custom search predicate. Defaults to case-insensitive substring match against `data.title`. */
  onSearch?: (searchString: string) => Node[];
  /** Custom select handler. Defaults to selecting the node and fitting view. */
  onSelectNode?: (node: Node) => void;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
}

interface NodeSearchHandlers {
  searchResults: Node[];
  searchString: string;
  onValueChange: (q: string) => void;
  onSelect: (node: Node) => void;
  onFocus: () => void;
}

function useNodeSearch({
  onSearch,
  onSelectNode,
  onOpenChange,
}: Pick<NodeSearchProps, "onSearch" | "onSelectNode" | "onOpenChange">): NodeSearchHandlers {
  const [searchResults, setSearchResults] = useState<Node[]>([]);
  const [searchString, setSearchString] = useState("");
  const { getNodes, fitView, setNodes } = useReactFlow<Node, BuiltInEdge>();

  const defaultSearch = (q: string): Node[] =>
    getNodes().filter((n) => getNodeTitle(n).toLowerCase().includes(q.toLowerCase()));

  const defaultSelect = (node: Node): void => {
    setNodes((ns) => ns.map((n) => (n.id === node.id ? { ...n, selected: true } : n)));
    fitView({ nodes: [node], duration: 500 });
  };

  const onValueChange = useCallback(
    (q: string) => {
      setSearchString(q);
      if (q.length === 0) return;
      onOpenChange?.(true);
      setSearchResults((onSearch ?? defaultSearch)(q));
    },
    [onSearch, onOpenChange, getNodes],
  );

  const onSelect = useCallback(
    (node: Node) => {
      (onSelectNode ?? defaultSelect)(node);
      setSearchString("");
      onOpenChange?.(false);
    },
    [onSelectNode, onOpenChange, fitView, setNodes],
  );

  const onFocus = useCallback(() => onOpenChange?.(true), [onOpenChange]);

  return { searchResults, searchString, onValueChange, onSelect, onFocus };
}

/**
 * Cmd/Ctrl+K toggles the dialog. Listener is scoped — keystrokes inside
 * input/textarea/contenteditable elements are ignored so the shortcut
 * never eats the user's typing.
 */
export function useNodeSearchDialog() {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!isCmdK(e) || isEditableTarget(e.target)) return;
      e.preventDefault();
      setOpen((v) => !v);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);
  return { open, onOpenChange: setOpen };
}

interface NodeSearchInternalProps {
  onSearch?: NodeSearchProps["onSearch"];
  onSelectNode?: NodeSearchProps["onSelectNode"];
  open?: boolean;
  onOpenChange?: NodeSearchProps["onOpenChange"];
}

function NodeSearchInternal({
  onSearch,
  onSelectNode,
  open,
  onOpenChange,
}: NodeSearchInternalProps) {
  const h = useNodeSearch({ onSearch, onSelectNode, onOpenChange });

  return (
    <>
      <CommandInput
        placeholder="Search nodes..."
        onValueChange={h.onValueChange}
        value={h.searchString}
        onFocus={h.onFocus}
      />
      {open && (
        <CommandList>
          {h.searchResults.length === 0 ? (
            <CommandEmpty>No results found. {h.searchString}</CommandEmpty>
          ) : (
            <CommandGroup heading="Nodes">
              {h.searchResults.map((node) => (
                <CommandItem key={node.id} onSelect={() => h.onSelect(node)}>
                  <span>{getNodeTitle(node)}</span>
                </CommandItem>
              ))}
            </CommandGroup>
          )}
        </CommandList>
      )}
    </>
  );
}

export function NodeSearch({ className, onSearch, onSelectNode }: NodeSearchProps) {
  const [open, setOpen] = useState(false);
  return (
    <Command
      shouldFilter={false}
      className={`rounded-lg border shadow-md md:min-w-[450px] ${className ?? ""}`}
    >
      <NodeSearchInternal
        onSearch={onSearch}
        onSelectNode={onSelectNode}
        open={open}
        onOpenChange={setOpen}
      />
    </Command>
  );
}

export interface NodeSearchDialogProps extends NodeSearchProps {
  title?: string;
}

export function NodeSearchDialog({
  onSearch,
  onSelectNode,
  open,
  onOpenChange,
  title = "Node Search",
}: NodeSearchDialogProps) {
  return (
    <CommandDialog open={open} onOpenChange={onOpenChange}>
      <DialogTitle className="sr-only">{title}</DialogTitle>
      <NodeSearchInternal
        onSearch={onSearch}
        onSelectNode={onSelectNode}
        open={open}
        onOpenChange={onOpenChange}
      />
    </CommandDialog>
  );
}
