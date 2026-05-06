/* =========================================================================
 * Rendering layer — shared between the subscribe-based logger and the
 * valtio-plugin adapter. Pure: takes the resolved options, ops, and
 * snapshots; emits console groups.
 * ========================================================================= */

export type ValtioOp = [
  op: string,
  path: (string | symbol)[],
  value?: unknown,
  prevValue?: unknown,
];

export interface FormattedOp {
  op: string;
  path: string;
  from?: unknown;
  to?: unknown;
  value?: unknown;
}

export type DiffKind = "add" | "remove" | "update";

export interface DiffEntry {
  kind: DiffKind;
  path: string;
  from?: unknown;
  to?: unknown;
}

export function formatOps(ops: readonly ValtioOp[]): FormattedOp[] {
  return ops.map(([op, path, value, prevValue]) => {
    const pathString = path.map((segment) => String(segment)).join(".");
    if (op === "set") return { op, path: pathString, from: prevValue, to: value };
    return { op, path: pathString, value };
  });
}

export function diffFromOps(ops: FormattedOp[]): DiffEntry[] {
  const entries: DiffEntry[] = [];
  for (const op of ops) {
    if (op.op === "set") {
      if (op.from === undefined) entries.push({ kind: "add", path: op.path, to: op.to });
      else entries.push({ kind: "update", path: op.path, from: op.from, to: op.to });
    } else if (op.op === "delete") {
      entries.push({ kind: "remove", path: op.path, from: op.value });
    }
  }
  return entries;
}

export function deriveActionName(ops: FormattedOp[]): string {
  if (ops.length === 0) return "NOOP";
  if (ops.length === 1) return `${ops[0].op.toUpperCase()} ${ops[0].path}`;
  const sameOp = ops.every((o) => o.op === ops[0].op);
  if (sameOp) return `${ops[0].op.toUpperCase()} × ${ops.length}`;
  return `BATCH (${ops.length} ops)`;
}

export interface LoggerColors {
  title: string;
  prevState: string;
  ops: string;
  nextState: string;
  error: string;
  diffAdd: string;
  diffRemove: string;
  diffUpdate: string;
}

export const DEFAULT_COLORS: LoggerColors = {
  title: "inherit",
  prevState: "#9E9E9E",
  ops: "#03A9F4",
  nextState: "#4CAF50",
  error: "#F20404",
  diffAdd: "#5AB55E",
  diffRemove: "#D42C2C",
  diffUpdate: "#03A9F4",
};

export type LogLevel = "log" | "info" | "warn" | "error";

export type ConsoleLike = Pick<
  Console,
  "log" | "info" | "warn" | "error" | "group" | "groupCollapsed" | "groupEnd"
>;

export interface LoggerCallbackContext {
  name: string;
  ops: FormattedOp[];
  prev: unknown;
  next: unknown;
}

export interface LoggerOptions {
  /** Which console method to use for state/ops lines. Defaults to `"log"`. */
  level?: LogLevel;
  /** Show the hh:mm:ss.SSS timestamp in the group header. Defaults to `true`. */
  timestamp?: boolean;
  /**
   * Whether to collapse the group by default, or a predicate to decide per-entry.
   * Defaults to `true` (collapsed).
   */
  collapsed?: boolean | ((ctx: LoggerCallbackContext) => boolean);
  /** Filter which entries are logged. Defaults to always-true. */
  predicate?: (ctx: LoggerCallbackContext) => boolean;
  /** Partial colour overrides merged with {@link DEFAULT_COLORS}. */
  colors?: Partial<LoggerColors>;
  /** Console implementation. Defaults to global `console`. */
  logger?: ConsoleLike;
  /** When `true`, errors thrown by transformers/renderers are caught and shown. */
  logErrors?: boolean;
  /** Show a human-readable diff below the ops. Defaults to `false` (redux-logger parity). */
  diff?: boolean;
  /** Filter when the diff block is rendered. */
  diffPredicate?: (ctx: LoggerCallbackContext) => boolean;
  /** Transform prev/next snapshot before logging (e.g. redact secrets). */
  stateTransformer?: (state: unknown, name: string) => unknown;
  /** Transform the ops array before logging. */
  opsTransformer?: (ops: FormattedOp[], name: string) => unknown;
  /** Transform an error before it is rendered. */
  errorTransformer?: (error: unknown) => unknown;
  /**
   * Replace the default coloured header line with a custom string.
   * Return `null` to keep the default formatter.
   */
  titleFormatter?: (
    ctx: LoggerCallbackContext & { actionName: string; timestamp: string | null },
  ) => string | null;
}

export interface ResolvedLoggerOptions {
  level: LogLevel;
  timestamp: boolean;
  collapsed: (ctx: LoggerCallbackContext) => boolean;
  predicate: (ctx: LoggerCallbackContext) => boolean;
  colors: LoggerColors;
  logger: ConsoleLike;
  logErrors: boolean;
  diff: boolean;
  diffPredicate: (ctx: LoggerCallbackContext) => boolean;
  stateTransformer: (state: unknown, name: string) => unknown;
  opsTransformer: (ops: FormattedOp[], name: string) => unknown;
  errorTransformer: (error: unknown) => unknown;
  titleFormatter:
    | ((
        ctx: LoggerCallbackContext & { actionName: string; timestamp: string | null },
      ) => string | null)
    | null;
}

export function buildDefaultOptions(): ResolvedLoggerOptions {
  return {
    level: "log",
    timestamp: true,
    collapsed: () => true,
    predicate: () => true,
    colors: { ...DEFAULT_COLORS },
    logger: console,
    logErrors: true,
    diff: false,
    diffPredicate: () => true,
    stateTransformer: (state) => state,
    opsTransformer: (ops) => ops,
    errorTransformer: (error) => error,
    titleFormatter: null,
  };
}

export function mergeOptions(
  base: ResolvedLoggerOptions,
  patch: LoggerOptions | undefined,
): ResolvedLoggerOptions {
  if (!patch) return base;
  const next: ResolvedLoggerOptions = { ...base };

  if (patch.level !== undefined) next.level = patch.level;
  if (patch.timestamp !== undefined) next.timestamp = patch.timestamp;
  if (patch.collapsed !== undefined) {
    next.collapsed =
      typeof patch.collapsed === "function" ? patch.collapsed : () => patch.collapsed as boolean;
  }
  if (patch.predicate !== undefined) next.predicate = patch.predicate;
  if (patch.colors !== undefined) next.colors = { ...base.colors, ...patch.colors };
  if (patch.logger !== undefined) next.logger = patch.logger;
  if (patch.logErrors !== undefined) next.logErrors = patch.logErrors;
  if (patch.diff !== undefined) next.diff = patch.diff;
  if (patch.diffPredicate !== undefined) next.diffPredicate = patch.diffPredicate;
  if (patch.stateTransformer !== undefined) next.stateTransformer = patch.stateTransformer;
  if (patch.opsTransformer !== undefined) next.opsTransformer = patch.opsTransformer;
  if (patch.errorTransformer !== undefined) next.errorTransformer = patch.errorTransformer;
  if (patch.titleFormatter !== undefined) next.titleFormatter = patch.titleFormatter;

  return next;
}

function timestamp(): string {
  const now = new Date();
  const hms = now.toLocaleTimeString(undefined, { hour12: false });
  const ms = String(now.getMilliseconds()).padStart(3, "0");
  return `${hms}.${ms}`;
}

function renderTitle(
  ctx: LoggerCallbackContext & { actionName: string; timestamp: string | null },
  opts: ResolvedLoggerOptions,
): { text: string; styles: string[] } {
  if (opts.titleFormatter) {
    const custom = opts.titleFormatter(ctx);
    if (custom !== null && custom !== undefined) return { text: custom, styles: [] };
  }
  const titleStyle = `color:${opts.colors.title};font-weight:normal`;
  const storeStyle = `color:${opts.colors.ops};font-weight:bold`;
  const actionStyle = `color:${opts.colors.title};font-weight:bold`;
  const parts: string[] = [`%cstore`, `%c${ctx.name}`];
  const styles: string[] = [titleStyle, storeStyle];
  if (ctx.timestamp) {
    parts.push(`%c@ ${ctx.timestamp}`);
    styles.push(titleStyle);
  }
  parts.push(`%c${ctx.actionName}`);
  styles.push(actionStyle);
  return { text: parts.join(" "), styles };
}

function renderDiff(
  diff: DiffEntry[],
  logger: ConsoleLike,
  level: LogLevel,
  colors: LoggerColors,
): void {
  if (diff.length === 0) return;
  const lineFn = logger[level] ?? logger.log;
  logger.groupCollapsed(`%c diff      `, `color:${colors.ops};font-weight:bold`);
  for (const entry of diff) {
    if (entry.kind === "add") {
      lineFn.call(
        logger,
        `%c+ ${entry.path}`,
        `color:${colors.diffAdd};font-weight:bold`,
        entry.to,
      );
    } else if (entry.kind === "remove") {
      lineFn.call(
        logger,
        `%c- ${entry.path}`,
        `color:${colors.diffRemove};font-weight:bold`,
        entry.from,
      );
    } else {
      lineFn.call(
        logger,
        `%c~ ${entry.path}`,
        `color:${colors.diffUpdate};font-weight:bold`,
        entry.from,
        "→",
        entry.to,
      );
    }
  }
  logger.groupEnd();
}

/**
 * Emit one Redux-logger-style group for a batched change.
 * Safe to call from either the subscribe-based core or the plugin adapter.
 */
export function emitLog(
  name: string,
  ops: FormattedOp[],
  prev: unknown,
  next: unknown,
  opts: ResolvedLoggerOptions,
): void {
  const ctx: LoggerCallbackContext = { name, ops, prev, next };
  if (!opts.predicate(ctx)) return;

  const actionName = deriveActionName(ops);
  const ts = opts.timestamp ? timestamp() : null;
  const collapsed = opts.collapsed(ctx);
  const logger = opts.logger;
  const groupFn = collapsed ? logger.groupCollapsed : logger.group;
  const lineFn = logger[opts.level] ?? logger.log;

  try {
    const { text, styles } = renderTitle({ ...ctx, actionName, timestamp: ts }, opts);
    groupFn.call(logger, text, ...styles);

    const transformedPrev = opts.stateTransformer(prev, name);
    const transformedOps = opts.opsTransformer(ops, name);
    const transformedNext = opts.stateTransformer(next, name);

    lineFn.call(
      logger,
      `%c prev state`,
      `color:${opts.colors.prevState};font-weight:bold`,
      transformedPrev,
    );
    lineFn.call(
      logger,
      `%c ops       `,
      `color:${opts.colors.ops};font-weight:bold`,
      transformedOps,
    );
    lineFn.call(
      logger,
      `%c next state`,
      `color:${opts.colors.nextState};font-weight:bold`,
      transformedNext,
    );

    if (opts.diff && opts.diffPredicate(ctx)) {
      renderDiff(diffFromOps(ops), logger, opts.level, opts.colors);
    }

    logger.groupEnd();
  } catch (error) {
    if (!opts.logErrors) throw error;
    try {
      logger.groupEnd();
    } catch {
      /* not inside a group — ignore */
    }
    logger.error(
      `%c logger error while rendering ${name}`,
      `color:${opts.colors.error};font-weight:bold`,
      opts.errorTransformer(error),
    );
  }
}
