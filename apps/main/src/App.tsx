import { useEffect } from "react";
import { EditorProvider, useEditor } from "com.db.tws.xsight.flow.editor";
import { ThemeProvider, useTheme } from "com.db.tws.xsight.flow.components";
import { EditorToolbar, FlowCanvas } from "com.db.tws.xsight.flow.editor";

const ALLOWED_ORIGINS = [window.location.origin, "http://localhost:5774"];

/** Bridges the `darkMode` config flag from the editor store to the ThemeProvider. */
function ConfigBridge({ children }: { children: React.ReactNode }) {
  const { darkMode } = useEditor();
  const { setTheme } = useTheme();

  useEffect(() => {
    setTheme(darkMode ? "dark" : "light");
  }, [darkMode, setTheme]);

  return <>{children}</>;
}

export function App() {
  return (
    <EditorProvider allowedOrigins={ALLOWED_ORIGINS}>
      <ThemeProvider>
        <ConfigBridge>
          <div className="flex h-screen flex-col bg-background text-foreground">
            <EditorToolbar />
            <div className="flex flex-1 overflow-hidden">
              {/* The Properties form floats next to the selected node/edge
                  inside the canvas — FlowCanvas mounts it. */}
              <FlowCanvas />
            </div>
          </div>
        </ConfigBridge>
      </ThemeProvider>
    </EditorProvider>
  );
}
