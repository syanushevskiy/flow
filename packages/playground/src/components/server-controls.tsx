import {
  Button,
  Input,
  Label,
  cn,
  stackVariants,
  headingVariants,
} from "com.db.tws.xsight.flow.components";
import { useServerControls, isAuthHeaderKey } from "../hooks/use-server-controls";
import { sectionContainer, inspectorPre } from "../playground.styles";

/**
 * Server fetch panel. Lets the playground user point at an HTTP endpoint,
 * supply arbitrary header rows (e.g. `Authorization: Basic ...`), and load
 * the returned FlowDocument into the editor — same path as picking an
 * example from the dropdown.
 *
 * Renders as a side panel to the right of `PlaygroundControls`. Collapse
 * is handled at the toolbar level (`HostControlsToolbar` in `App.tsx`),
 * which hides the entire host-controls row.
 *
 * Header values whose key matches `auth|token|key|secret|password` are
 * masked. **Playground only** — do not paste production credentials.
 */
export function ServerControls() {
  const {
    url,
    setUrl,
    headers,
    setHeaderAt,
    addHeader,
    removeHeader,
    status,
    handleLoad,
    lastLoaded,
  } = useServerControls();

  const isLoading = status.kind === "loading";

  return (
    <section
      className={cn(
        sectionContainer,
        stackVariants({ direction: "col", gap: "sm" }),
        "flex-1 min-w-0 border-l bg-muted/30",
      )}
      aria-label="Server controls"
    >
      <div className={stackVariants({ direction: "col", gap: "xs" })}>
        <h3 className={headingVariants({ level: "h4" })}>Load From Server</h3>
        <p className="text-xs text-muted-foreground">
          Playground only — do not paste production credentials.
        </p>
      </div>

      <div className={stackVariants({ direction: "row", gap: "sm", align: "center" })}>
        <Label htmlFor="server-url" className="sr-only">
          Server URL
        </Label>
        <Input
          id="server-url"
          type="url"
          value={url}
          onChange={(e) => setUrl(e.target.value)}
          placeholder="https://example.com/api/flow"
          aria-label="Server URL"
          className="flex-1"
        />
        <Button onClick={handleLoad} disabled={isLoading} aria-label="Load Flow" variant="default">
          {isLoading ? "Loading…" : "Load Flow"}
        </Button>
      </div>

      <fieldset className="rounded-md border bg-background p-2">
        <legend className="px-1 text-xs text-muted-foreground">Headers</legend>
        <div className={stackVariants({ direction: "col", gap: "xs" })}>
          {headers.map((row, i) => (
            <div
              key={row.id}
              className={stackVariants({ direction: "row", gap: "xs", align: "center" })}
            >
              <Label htmlFor={`header-${row.id}-name`} className="sr-only">
                Header {i + 1} name
              </Label>
              <Input
                id={`header-${row.id}-name`}
                type="text"
                value={row.key}
                onChange={(e) => setHeaderAt(row.id, { key: e.target.value })}
                placeholder="Header name"
                aria-label={`Header ${i + 1} name`}
                className="h-8 flex-1 text-xs"
              />
              <Label htmlFor={`header-${row.id}-value`} className="sr-only">
                Header {i + 1} value
              </Label>
              <Input
                id={`header-${row.id}-value`}
                type={isAuthHeaderKey(row.key) ? "password" : "text"}
                value={row.value}
                onChange={(e) => setHeaderAt(row.id, { value: e.target.value })}
                placeholder="value"
                aria-label={`Header ${i + 1} value`}
                autoComplete="off"
                data-1p-ignore
                data-lpignore="true"
                className="h-8 flex-[2] text-xs"
              />
              <Button
                variant="outline"
                size="sm"
                onClick={() => removeHeader(row.id)}
                disabled={headers.length === 1}
                aria-label={`Remove header ${i + 1}`}
                className="h-8 w-8 p-0 text-base leading-none"
              >
                ×
              </Button>
            </div>
          ))}
        </div>
        <Button
          variant="outline"
          size="sm"
          onClick={addHeader}
          aria-label="Add header"
          className="mt-2 h-7 border-dashed text-xs"
        >
          + Add header
        </Button>
      </fieldset>

      {status.kind === "error" ? (
        <p role="alert" className="text-xs text-destructive">
          {status.message}
        </p>
      ) : null}
      {status.kind === "success" ? (
        <p className="text-xs text-node-success">{status.message}</p>
      ) : null}

      {lastLoaded ? (
        <details>
          <summary className="cursor-pointer text-xs text-muted-foreground">
            Last loaded data
          </summary>
          <pre className={inspectorPre}>{JSON.stringify(lastLoaded, null, 2)}</pre>
        </details>
      ) : null}
    </section>
  );
}
