# Playground

Local development host that simulates a third-party app embedding the
Flow editor in an iframe. **Not publishable.**

```
pnpm --filter com.db.tws.xsight.flow.playground dev
```

## Loading flows

Two paths exercise the same `sendFlowData` channel:

1. **Examples dropdown** — pick from the bundled `flow-data-examples`.
2. **Load From Server panel** — type a URL, optionally add header rows
   (e.g. `Authorization: Basic …`), click **Load Flow**. The fetcher
   parses the response against `flowDocumentSchema` and applies it.

## CORS — read this before pointing at a real server

The playground runs on `http://localhost:5774`. The `Load Flow` button
issues a browser `fetch(url)` from that origin. Most production
servers will reject the request unless they explicitly allow the
playground's origin via `Access-Control-Allow-Origin`. When that
happens, the browser surfaces the failure as a generic `TypeError` —
the panel shows `Network error — possibly CORS. Check the server's
allowed origins.`

Two practical options:

- **Server-side**: add `http://localhost:5774` to the server's CORS
  allow-list (and re-allow the `Authorization` header if it's
  required).
- **Client-side proxy**: add a `server.proxy` block to
  `packages/playground/vite.config.ts` that forwards a known prefix
  (e.g. `/proxy`) to your target server and use that prefix in the URL
  field. This avoids the cross-origin request entirely.

```ts
// vite.config.ts
export default defineConfig({
  // ...
  server: {
    proxy: {
      "/proxy": {
        target: "https://your-server.example.com",
        changeOrigin: true,
        rewrite: (p) => p.replace(/^\/proxy/, ""),
      },
    },
  },
});
```

Then point the URL field at `/proxy/api/flow`.

## Credentials

The Server panel is **playground only**. Header values whose key
matches `auth | token | key | secret | password` render with
`type="password"` and `autoComplete="off"`, but the value still travels
in plaintext within the page's memory and the network tab. Do not
paste production credentials.
