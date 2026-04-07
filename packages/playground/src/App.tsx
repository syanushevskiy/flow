import { ThemeProvider } from "@flow/components";
import { EditorToolbar, EditorSidebar, FlowCanvas } from "@flow/editor";

export function App() {
  return (
    <ThemeProvider>
      <div className="flex h-screen flex-col bg-background text-foreground">
        <EditorToolbar />
        <div className="flex flex-1 overflow-hidden">
          <FlowCanvas />
          <EditorSidebar />
        </div>
      </div>
    </ThemeProvider>
  );
}
