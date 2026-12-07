// Makes the published type declarations readable by TypeScript 4.1 — the
// version an Angular 11 app compiles with — and fails the build when they
// cannot be.
//
// The bundler writes `export { type A, type B, fn }`; inline `type`
// modifiers arrived in TypeScript 4.5. In a .d.ts every name is a
// declaration already, so `export { A, B, fn }` means the same thing to
// every TypeScript version.
//
// Usage: node scripts/legacy-dts.mjs (run by `pnpm build`, after tsup)

import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const DIST = fileURLToPath(new URL("../dist/", import.meta.url));
const FILES = ["index.d.ts", "index.d.mts"];

/** Syntax newer than TypeScript 4.1 that must never reach the declarations. */
const TOO_NEW = [
  { pattern: /^\s*(?:import|export)\s*\{[^}]*\btype\s/m, what: "inline `type` modifiers (TS 4.5)" },
  { pattern: /^\s*(?:import|export)\s+type\s*\*/m, what: "`export type *` (TS 5.0)" },
  { pattern: /\bsatisfies\b/, what: "`satisfies` (TS 4.9)" },
  { pattern: /\baccessor\s+\w/, what: "`accessor` fields (TS 4.9)" },
  { pattern: /<\s*const\s+[A-Z]\w*/, what: "`const` type parameters (TS 5.0)" },
  { pattern: /<\s*(?:in|out)\s+[A-Z]\w*/, what: "variance annotations (TS 4.7)" },
  { pattern: /\bAwaited</, what: "`Awaited` (TS 4.5 lib)" },
  { pattern: /\bNoInfer</, what: "`NoInfer` (TS 5.4 lib)" },
  {
    pattern: /^\s*import\s[^;]*\sfrom\s/m,
    what: "an import from another package (the types must stand alone)",
  },
];

/** The declarations without comments, so a word in a doc comment never trips a check. */
function withoutComments(source) {
  return source.replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "");
}

/** `export { type A, type B, fn }` → `export { A, B, fn }`. */
function dropInlineTypeModifiers(source) {
  return source.replace(
    /^(\s*export\s*\{)([^}]*)(\})/gm,
    (_line, open, names, close) => open + names.replace(/\btype\s+/g, "") + close,
  );
}

const problems = [];
for (const file of FILES) {
  const path = DIST + file;
  const legacy = dropInlineTypeModifiers(readFileSync(path, "utf8"));
  writeFileSync(path, legacy);
  const code = withoutComments(legacy);
  for (const { pattern, what } of TOO_NEW) {
    if (pattern.test(code)) problems.push(`${file}: ${what}`);
  }
}

if (problems.length > 0) {
  console.error(
    "Type declarations are not readable by TypeScript 4.1:\n  " + problems.join("\n  "),
  );
  process.exit(1);
}
console.log(`Type declarations checked for TypeScript 4.1: ${FILES.join(", ")}`);
