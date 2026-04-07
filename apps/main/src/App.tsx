import { EditorProvider } from "@flow/editor";
import { ThemeProvider } from "@flow/components";
import { EditorToolbar, EditorSidebar, FlowCanvas } from "@flow/editor";

const ALLOWED_ORIGINS = [window.location.origin, "http://localhost:5774"];

export function App() {
  return (
    <EditorProvider allowedOrigins={ALLOWED_ORIGINS}>
      <ThemeProvider>
        <div className="flex h-screen flex-col bg-background text-foreground">
          <EditorToolbar />
          <div className="flex flex-1 overflow-hidden">
            <FlowCanvas />
            <EditorSidebar />
          </div>
        </div>
      </ThemeProvider>
    </EditorProvider>
  );
}
