import { Array as Arr, Order, Schema, String as Str, pipe } from "effect";

/** @hime5 monkey-test.finding.max-detail */
const MAX_DETAIL = 240;

/** @hime5 monkey-test.finding.finding-kind */
export const FindingKind = Schema.Enum({
  cliStartup: "cli-startup",
  docBuild: "doc-build",
  docLayout: "doc-layout",
  pageLayout: "page-layout",
  cliCrash: "cli-crash",
  cliHang: "cli-hang",
  pageLoad: "page-load",
  pageError: "page-error",
  pageServerError: "page-server-error",
  pageMissing: "page-missing",
  pageBlocked: "page-blocked",
  pagePreview: "page-preview",
  desktopLoad: "desktop-load",
  desktopError: "desktop-error",
  desktopServerError: "desktop-server-error",
  desktopMissing: "desktop-missing",
  desktopBlocked: "desktop-blocked",
  mcpContract: "mcp-contract",
  mcpServerError: "mcp-server-error",
  mcpCrash: "mcp-crash",
  mcpHang: "mcp-hang",
} as const);

/** @hime5 monkey-test.finding.finding-schema */
export const FindingSchema = Schema.Struct({
  kind: FindingKind,
  target: Schema.String,
  detail: Schema.String,
});

export type Finding = typeof FindingSchema.Type;

const oneLine = (text: string): string =>
  pipe(text, Str.replaceAll(/\s+/gu, " "), Str.trim, Str.takeLeft(MAX_DETAIL));

export const findingOf = (found: Finding): Finding => ({
  kind: found.kind,
  target: oneLine(found.target),
  detail: oneLine(found.detail),
});

export const installFailureOf = (input: Readonly<{ target: string; output: string }>): Finding =>
  findingOf({
    kind: FindingKind.enums.cliStartup,
    target: input.target,
    detail: `npm install failed ${input.output}`,
  });

export const lineOf = ({ kind, target, detail }: Finding): string => `${kind} ${target} ${detail}`;

export const sortedFindings = (findings: readonly Finding[]): readonly Finding[] =>
  pipe(
    findings,
    Arr.map((found) => findingOf(found)),
    Arr.dedupeWith((left, right) => lineOf(left) === lineOf(right)),
    Arr.sortWith((found) => lineOf(found), Order.String),
  );
