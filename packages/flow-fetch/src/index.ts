import type { FlowDocument } from "com.db.tws.xsight.flow.api";
import { flowDocumentSchema } from "com.db.tws.xsight.flow.schema";

/** Options for {@link fetchFlow}. */
export interface FetchFlowOptions {
  /** Absolute URL to GET. */
  url: string;
  /** Optional request headers (e.g. `{ Authorization: basicAuth(u, p) }`). */
  headers?: Record<string, string>;
  /** Optional abort signal. */
  signal?: AbortSignal;
  /**
   * Override `globalThis.fetch` for testing or non-browser hosts. Defaults
   * to the platform's `fetch`. The argument is the standard Fetch API
   * function signature.
   */
  fetch?: typeof globalThis.fetch;
}

/**
 * Tagged error type thrown by {@link fetchFlow}. Discriminate on `kind`
 * to react to network outages (`"network"`), HTTP failures with a
 * `status` (`"http"`), or validation failures with the underlying
 * {@link ZodError} on `cause` (`"validation"`).
 */
export class FlowFetchError extends Error {
  readonly kind: "network" | "http" | "validation";
  readonly status?: number;
  readonly cause?: unknown;

  constructor(
    kind: "network" | "http" | "validation",
    message: string,
    options: { status?: number; cause?: unknown } = {},
  ) {
    super(message);
    this.name = "FlowFetchError";
    this.kind = kind;
    this.status = options.status;
    this.cause = options.cause;
  }
}

/**
 * Builds a `Basic <base64>` Authorization header value from a username
 * and password. Use as:
 *
 * ```ts
 * fetchFlow({ url, headers: { Authorization: basicAuth(user, pass) } });
 * ```
 *
 * Browser playgrounds should NOT persist the username/password. The
 * returned value is the full header value (including the `Basic` prefix),
 * not just the base64 component.
 */
export function basicAuth(user: string, pass: string): string {
  // `btoa` exists in browsers and in Node 16+. Encode the userinfo as
  // ASCII; non-ASCII credentials are extremely rare in basic auth.
  const credentials = `${user}:${pass}`;
  const encoded =
    typeof btoa === "function"
      ? btoa(credentials)
      : Buffer.from(credentials, "utf-8").toString("base64");
  return `Basic ${encoded}`;
}

/**
 * Fetches a {@link FlowDocument} from `url` and validates it against
 * the canonical {@link flowDocumentSchema}. Resolves with the parsed
 * document or throws a {@link FlowFetchError}.
 */
export async function fetchFlow(opts: FetchFlowOptions): Promise<FlowDocument> {
  const { url, headers, signal, fetch: fetchImpl = globalThis.fetch } = opts;

  let response: Response;
  try {
    response = await fetchImpl(url, { headers, signal });
  } catch (err) {
    // Re-throw AbortError as-is so callers can detect cancellation
    // without unwrapping a FlowFetchError.
    if (err instanceof DOMException && err.name === "AbortError") throw err;
    throw new FlowFetchError("network", `network error fetching ${url}`, { cause: err });
  }

  if (!response.ok) {
    throw new FlowFetchError("http", `HTTP ${response.status} fetching ${url}`, {
      status: response.status,
    });
  }

  const body: unknown = await response.json().catch((cause: unknown) => {
    throw new FlowFetchError("validation", `invalid JSON in response from ${url}`, { cause });
  });

  const parsed = flowDocumentSchema.safeParse(body);
  if (!parsed.success) {
    throw new FlowFetchError(
      "validation",
      `response from ${url} did not match the FlowDocument schema`,
      { cause: parsed.error },
    );
  }
  return parsed.data;
}

export type { FlowDocument } from "com.db.tws.xsight.flow.api";
