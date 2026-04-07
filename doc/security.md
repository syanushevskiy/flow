# Security Guidelines

This project is built for an enterprise banking context. Security is a hard requirement at every layer.

---

## Input Sanitization

### All Inputs Are Untrusted

Every piece of data entering the application — iframe messages, URL parameters, user input, API responses — must be treated as untrusted.

#### Rules

- **Never inject raw user input into the DOM.** React's JSX escaping handles most XSS, but `dangerouslySetInnerHTML` is **banned**.
- **Validate all iframe message payloads** against the strictly-typed `IframeMessage` discriminated union at runtime, not just at compile time. Use a schema validation library (e.g., Zod) at the API boundary.
- **Sanitize node labels and user-editable text** before rendering. Strip or escape HTML entities.
- **Validate URLs** before passing to `<a href>` or `window.open`. Only allow `https:` protocol.

```tsx
// GOOD — runtime validation at iframe boundary
import { z } from "zod";

const flowDataSchema = z.object({
  nodes: z.array(hierarchyNodeSchema),
  edges: z.array(flowEdgeSchema).optional(),
  viewport: z.object({ x: z.number(), y: z.number(), zoom: z.number() }).optional(),
});

const flowMessagePayloadSchema = z.object({
  data: flowDataSchema,
  config: z.object({ /* ... */ }).optional(),
});

function validateMessage(raw: unknown): IframeMessage | null {
  // ... validate type field, then validate payload against matching schema
}

// BAD — trusting the payload shape
function handleMessage(event: MessageEvent) {
  const msg = event.data as IframeMessage; // ❌ type assertion is not runtime validation
  processFlow(msg.payload.nodes); // could crash or inject bad data
}
```

### Banned Patterns

```tsx
// BANNED: dangerouslySetInnerHTML
<div dangerouslySetInnerHTML={{ __html: userContent }} />

// BANNED: eval and Function constructor
eval(userInput);
new Function(userInput)();

// BANNED: innerHTML assignment
element.innerHTML = userContent;

// BANNED: javascript: protocol in URLs
<a href={`javascript:${action}`}>

// BANNED: unvalidated URL navigation
window.open(userProvidedUrl);
```

---

## Content Security Policy (CSP)

The application must serve a strict CSP header. Recommended policy:

```
Content-Security-Policy:
  default-src 'self';
  script-src 'self';
  style-src 'self' 'unsafe-inline';
  img-src 'self' data: https:;
  font-src 'self';
  connect-src 'self' https://api.example.com;
  frame-ancestors 'self' https://*.trusted-host.com;
  frame-src 'self';
  object-src 'none';
  base-uri 'self';
  form-action 'self';
```

Key rules:
- **No `unsafe-eval`** — ever.
- **`frame-ancestors`** must list only trusted parent origins that may embed this app.
- **`connect-src`** must whitelist only known API endpoints.
- `style-src 'unsafe-inline'` is required for Tailwind's runtime styles. This is an accepted trade-off.

---


## Sensitive Data Handling

### Rules

- **Never store sensitive data (tokens, PII, financial data) in valtio stores** that are visible to all components. Use a dedicated, scoped service with controlled access.
- **Never log sensitive data** to `console.log`, `console.error`, or external logging services.
- **Never include sensitive data in error messages** shown to users or sent to error tracking.
- **Clear sensitive data on logout** — wipe stores, clear `localStorage`, clear `sessionStorage`.
- **Prefer `sessionStorage` over `localStorage`** for authentication tokens — tokens should not persist across browser sessions.

### Classification

| Level | Examples | Storage | Logging |
|-------|---------|---------|---------|
| **Public** | Theme preference, UI state | `localStorage` OK | OK to log |
| **Internal** | Node data, flow configuration | Valtio stores, `sessionStorage` | Log IDs only, not content |
| **Confidential** | Auth tokens, API keys | `sessionStorage` only, encrypted if possible | Never log |
| **Restricted** | PII, financial data | Never in client state — fetch on demand, discard after use | Never log |

---

## Error Handling

### User-Facing Errors

- Show generic, helpful messages to users. Never expose stack traces, internal IDs, or server error details.
- Use a centralized `ErrorBoundary` at the app level and per major section (canvas, sidebar, editor).

```tsx
// GOOD — generic user message
<ErrorFallback
  message="Something went wrong. Please refresh the page."
  onRetry={retry}
/>

// BAD — exposing internals
<div>Error: TypeError: Cannot read properties of undefined (reading 'nodes') at FlowCanvas.tsx:42</div>
```

### Error Boundaries

```tsx
// apps/main — wrap major sections independently
<ErrorBoundary fallback={<CanvasErrorFallback />}>
  <FlowCanvas />
</ErrorBoundary>
<ErrorBoundary fallback={<SidebarErrorFallback />}>
  <Sidebar />
</ErrorBoundary>
```

If one section crashes, the rest of the application remains functional.

### Logging Errors

- Log to a structured error tracking service (not `console.log` in production).
- Include: error type, component/store that threw, timestamp, user action that caused it.
- Exclude: tokens, PII, full payloads, stack traces with source maps in production builds.

---

## Audit Logging

For banking applications, critical user actions must be logged for audit:

| Action Category | Examples |
|----------------|----------|
| Authentication | Login, logout, session expiry |
| Data mutation | Node created, node deleted, edge modified, flow saved |
| Configuration change | Theme changed, editor mode changed |
| Security event | Invalid iframe origin rejected, malformed message received |

Audit events should be dispatched via a dedicated `AuditService` (in `packages/editor/src/services/`):

```tsx
// services/audit.service.ts
interface AuditEvent {
  action: string;
  category: "auth" | "data" | "config" | "security";
  timestamp: number;
  metadata?: Record<string, string | number>;
}

export interface AuditService {
  log(event: AuditEvent): void;
  flush(): Promise<void>;
}
```

Actions that create audit events should call the service from the store action layer:

```tsx
// stores/actions/delete-node.action.ts
export function deleteNodeWithAudit(nodeId: string, audit: AuditService) {
  removeNode(nodeId);
  audit.log({
    action: "node.deleted",
    category: "data",
    timestamp: Date.now(),
    metadata: { nodeId },
  });
}
```

---

## Dependency Governance

### Rules

- **Audit dependencies monthly** — run `pnpm audit` and resolve all critical/high vulnerabilities.
- **Pin exact versions** in `package.json` for production dependencies. Use `save-exact=true` in `.npmrc`.
- **No new dependencies without review.** Adding a new package requires: (1) justification, (2) license check (MIT, Apache 2.0, BSD OK — no GPL in enterprise), (3) maintenance status check (last publish, open issues, bus factor).
- **Prefer well-maintained, widely-used packages** over niche or unmaintained alternatives.
- **Keep the dependency tree shallow.** Avoid packages that pull in hundreds of transitive dependencies.
- **Lock file (`pnpm-lock.yaml`) must always be committed.** Never `.gitignore` the lock file.

### Banned Categories

- No packages that execute arbitrary code at install time (`postinstall` scripts from unknown sources).
- No packages that phone home or collect telemetry without explicit opt-in.
- No packages with known CVEs that remain unpatched.

---

## Environment and Secrets

### Rules

- **Never commit secrets** (`.env` files, API keys, tokens) to the repository.
- `.env` files must be listed in `.gitignore`.
- Use `.env.example` with placeholder values for documentation.
- Production secrets are injected via CI/CD environment variables — never baked into the build.
- **Different environments** (`development`, `staging`, `production`) must use different API endpoints, origins, and keys. Never reuse production credentials in development.

### Allowed Origins by Environment

```
development:  http://localhost:*
staging:      https://staging.bank.example.com
production:   https://portal.bank.example.com, https://admin.bank.example.com
```

---

## HTTPS

- All environments (including staging) must use HTTPS.
- HTTP must redirect to HTTPS — never serve over plain HTTP.
- HSTS header must be enabled in production.

---

## Security Checklist (Per PR)

- [ ] No `dangerouslySetInnerHTML`, `eval`, `innerHTML`, or `javascript:` URLs
- [ ] Iframe message payloads validated at runtime (not just TypeScript types)
- [ ] No sensitive data logged or exposed in error messages
- [ ] No new dependencies without justification and license check
- [ ] No secrets committed (`.env`, API keys, tokens)
- [ ] CSP-compatible — no inline scripts, no `eval`
- [ ] Origin validation in place for any new `postMessage` handlers
- [ ] Error boundaries wrap new sections
- [ ] Audit events emitted for data mutations
