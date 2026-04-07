import { CrossIframeProvider, CoreProvider } from "@flow/client";
import { ThemeProvider } from "@flow/components";
import { EditorToolbar, EditorSidebar, FlowCanvas } from "@flow/editor";

const ALLOWED_ORIGINS = [window.location.origin];

export function App() {
  return (
    <CrossIframeProvider allowedOrigins={ALLOWED_ORIGINS}>
      <CoreProvider>
        <ThemeProvider>
          <div className="flex h-screen flex-col bg-background text-foreground">
            <EditorToolbar />
            <div className="flex flex-1 overflow-hidden">
              <FlowCanvas />
              <EditorSidebar />
            </div>
          </div>
        </ThemeProvider>
      </CoreProvider>
    </CrossIframeProvider>
  );
}
