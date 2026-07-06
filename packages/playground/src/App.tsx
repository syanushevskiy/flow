import { FlowProvider, FlowEditor } from "com.db.tws.xsight.flow.client";
import {
  Button,
  Label,
  cn,
  stackVariants,
  headingVariants,
  textVariants,
} from "com.db.tws.xsight.flow.components";
import { usePlaygroundControls } from "./hooks/use-playground-controls";
import { useExecutionReplayer } from "./hooks/use-execution-replayer";
import { useHostControlsToolbar } from "./hooks/use-host-controls-toolbar";
import { ServerControls } from "./components/server-controls";
import { sectionContainer, inspectorPre } from "./playground.styles";

function PlaygroundControls() {
  const {
    isReady,
    lastEvent,
    selectedIndex,
    setSelectedIndex,
    lastSent,
    isLoadingFlow,
    handleSend,
    allExamples,
    selectedDescription,
    currentExample,
  } = usePlaygroundControls();
  const replayer = useExecutionReplayer(currentExample);

  return (
    <section
      className={cn(
        sectionContainer,
        stackVariants({ direction: "col", gap: "sm" }),
        "flex-1 min-w-0",
      )}
      aria-label="Playground controls"
    >
      <h2 className={headingVariants({ level: "h4" })}>Playground Controls (Host Side)</h2>
      <p className={textVariants({ size: "sm", muted: true })}>
        Editor ready: <strong className="text-foreground">{isReady ? "Yes" : "No"}</strong>
      </p>

      <div className={stackVariants({ direction: "row", gap: "sm", align: "center" })}>
        <Label htmlFor="playground-example" className="sr-only">
          Select example
        </Label>
        <select
          id="playground-example"
          value={selectedIndex}
          onChange={(e) => setSelectedIndex(Number(e.target.value))}
          aria-label="Select example"
          className="h-10 rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {allExamples.map((ex, i) => (
            <option key={ex.name} value={i}>
              {ex.name}
            </option>
          ))}
        </select>
        <Button onClick={handleSend} disabled={!isReady || isLoadingFlow}>
          Send
        </Button>
        {isLoadingFlow && (
          <span
            role="status"
            aria-live="polite"
            className="text-xs text-muted-foreground animate-pulse"
          >
            Loading flow…
          </span>
        )}
      </div>

      <p className="text-xs text-muted-foreground">{selectedDescription}</p>

      {replayer.available && (
        <div
          // role="group" makes the aria-label valid — a label on a generic
          // <div> is ignored by assistive tech.
          role="group"
          className={stackVariants({ direction: "row", gap: "sm", align: "center" })}
          aria-label="Execution replay"
        >
          <span className="text-xs font-medium">Execution replay:</span>
          <Button
            variant="outline"
            size="sm"
            onClick={replayer.onPlayPause}
            disabled={isLoadingFlow || replayer.atEnd}
          >
            {replayer.playing ? "Pause" : "Play"}
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={replayer.onStep}
            disabled={isLoadingFlow || replayer.atEnd}
          >
            Step
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={replayer.onReset}
            disabled={isLoadingFlow || replayer.frameIndex < 0}
          >
            Reset
          </Button>
          <span className="text-xs text-muted-foreground" aria-live="polite">
            frame {replayer.frameIndex + 1}/{replayer.frameCount}
          </span>
        </div>
      )}

      {lastSent ? (
        <details>
          <summary className="cursor-pointer text-xs text-muted-foreground">Last sent data</summary>
          <pre className={inspectorPre}>{JSON.stringify(lastSent, null, 2)}</pre>
        </details>
      ) : null}

      {lastEvent ? (
        <pre className={inspectorPre}>Last event: {JSON.stringify(lastEvent, null, 2)}</pre>
      ) : null}
    </section>
  );
}

/**
 * Wraps the host-side playground + server controls in a collapsible
 * toolbar so the embedded `FlowEditor` can fill the viewport. When
 * collapsed, only a thin strip with the expand button remains.
 */
function HostControlsToolbar() {
  const { isOpen, onToggle } = useHostControlsToolbar();

  return (
    <div className="flex flex-col border-b bg-muted/30">
      <div
        className={cn(
          stackVariants({ direction: "row", justify: "between", align: "center", gap: "sm" }),
          "border-b bg-muted px-3 py-1 text-xs text-muted-foreground",
        )}
      >
        <span>Host controls</span>
        <Button
          variant="outline"
          size="sm"
          onClick={onToggle}
          aria-expanded={isOpen}
          aria-label={isOpen ? "Collapse host controls" : "Expand host controls"}
          className="h-6 gap-1 px-2 text-xs"
        >
          {isOpen ? "▲ Hide" : "▼ Show"}
        </Button>
      </div>
      <div
        className={cn("flex flex-row items-stretch bg-background", isOpen ? "" : "hidden")}
        aria-hidden={!isOpen}
      >
        <PlaygroundControls />
        <ServerControls />
      </div>
    </div>
  );
}

export function App() {
  return (
    <FlowProvider allowedOrigins={["http://localhost:5773", "http://localhost:5774"]}>
      <div className="flex h-screen flex-col bg-background text-foreground">
        <HostControlsToolbar />
        <FlowEditor src="http://localhost:5773/xsight-flow/" className="flex-1" />
      </div>
    </FlowProvider>
  );
}
