import { Array as Arr, Match, Option, Record as Rec, String as Str, pipe } from "effect";

import { isNative } from "./tauri-mock.ts";

/** @hime5 monkey-test.request-rules.read-only-methods */
const READ_ONLY_METHODS = ["GET", "HEAD", "OPTIONS"] as const;

/** @hime5 monkey-test.request-rules.empty-exports */
const EMPTY_EXPORTS: Readonly<Record<string, string>> = {
  "/v1/traces": '{"resourceSpans":[]}',
  "/v1/logs": '{"resourceLogs":[]}',
  "/v1/metrics": '{"resourceMetrics":[]}',
};

/** @hime5 monkey-test.request-rules.page-parts */
const PAGE_PARTS: readonly string[] = [
  "stylesheet",
  "image",
  "media",
  "font",
  "script",
  "manifest",
];

/** @hime5 monkey-test.request-rules.not-found */
const NOT_FOUND = 404;

/** @hime5 monkey-test.request-rules.request-facts */
export type RequestFacts = Readonly<{
  method: string;
  url: string;
  origin: string;
  isNavigation: boolean;
}>;

export const originOf = (url: string): string => new URL(url).origin;

export const isReadOnly = (method: string): boolean =>
  pipe(
    READ_ONLY_METHODS,
    Arr.some((allowed) => allowed === Str.toUpperCase(method)),
  );

/** @hime5 monkey-test.request-rules.answer */
export type Answer = "abort" | "fulfill" | "continue";

const leavesOrigin = (request: RequestFacts): boolean =>
  request.isNavigation && originOf(request.url) !== request.origin;

export const emptyExportFor = (url: string): Option.Option<string> =>
  pipe(
    Rec.toEntries(EMPTY_EXPORTS),
    Arr.findFirst(([path]) => Str.endsWith(path)(new URL(url).pathname)),
    Option.map(([, body]) => body),
  );

const writes = ({ method, url }: RequestFacts): boolean =>
  !isReadOnly(method) && Option.isNone(emptyExportFor(url));

export const answerOf = (request: RequestFacts): Answer =>
  Match.value(request).pipe(
    Match.when(leavesOrigin, () => "abort" as const),
    Match.when(
      ({ url }) => isNative(url),
      () => "fulfill" as const,
    ),
    Match.when(writes, () => "fulfill" as const),
    Match.orElse(() => "continue" as const),
  );

export const carriesBearer = (request: RequestFacts): boolean =>
  originOf(request.url) === request.origin;

/** @hime5 monkey-test.request-rules.response-facts */
export type ResponseFacts = Readonly<{
  status: number;
  url: string;
  origin: string;
  resourceType: string;
}>;

export const isMissing = ({ status, url, origin, resourceType }: ResponseFacts): boolean =>
  status === NOT_FOUND &&
  originOf(url) === origin &&
  (Arr.contains(PAGE_PARTS, resourceType) || Option.isSome(emptyExportFor(url)));
