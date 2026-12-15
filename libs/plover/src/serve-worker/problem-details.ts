import { Effect, Option, Record as Rec, Schema, pipe } from "effect";
import type { Cause } from "effect";
import { HttpServerResponse } from "effect/http";

import { INTERNAL, deniedOf } from "./defects.ts";

/**
 * @hime5 plover.problem-details.problem-type
 * @internal
 */
export const PROBLEM_TYPE = "application/problem+json";

/** @hime5 plover.problem-details.titles */
const TITLES: Readonly<Record<string, string>> = {
  "400": "Bad Request",
  "401": "Unauthorized",
  "403": "Forbidden",
  "404": "Not Found",
  "409": "Conflict",
  "410": "Gone",
  "413": "Content Too Large",
  "422": "Unprocessable Content",
  "429": "Too Many Requests",
  "500": "Internal Server Error",
  "504": "Gateway Timeout",
};

/**
 * @hime5 plover.problem-details.problem-fields
 * @internal
 */
export const ProblemFields = {
  type: Schema.String,
  title: Schema.String,
  status: Schema.Finite,
  detail: Schema.optionalKey(Schema.String),
  instance: Schema.String,
  traceId: Schema.optionalKey(Schema.String),
};

/**
 * @hime5 plover.problem-details.problem-details
 * @internal
 */
export const ProblemDetails = Schema.Struct(ProblemFields);

/**
 * @hime5 plover.problem-details.problem
 * @internal
 */
export type Problem = typeof ProblemDetails.Type;

/** @internal */
export const titleOf = (status: number): string =>
  pipe(
    Rec.get(TITLES, `${status}`),
    Option.getOrElse(() => "Error"),
  );

/** @internal */
export const currentTraceId: Effect.Effect<Option.Option<string>> = Effect.currentSpan.pipe(
  Effect.map((span) => span.traceId),
  Effect.option,
);

/** @hime5 plover.problem-details.relative-base */
const RELATIVE_BASE = "http://plover.invalid";

const pathOf = (url: string): string => new URL(url, RELATIVE_BASE).pathname;

/** @internal */
export const problemOf = (
  status: number,
  url: string,
  detail: Option.Option<string>,
): Effect.Effect<Problem> =>
  Effect.gen(function* problem() {
    const traceId = yield* currentTraceId;
    const known = { type: "about:blank", title: titleOf(status), status, instance: pathOf(url) };
    return { ...known, ...Rec.getSomes({ detail, traceId }) };
  });

/** @internal */
export const problemResponse = (
  problem: Problem,
  headers: Readonly<Record<string, string>>,
): HttpServerResponse.HttpServerResponse =>
  HttpServerResponse.jsonUnsafe(problem, {
    status: problem.status,
    contentType: PROBLEM_TYPE,
    headers: { "cache-control": "no-store", ...headers },
  });

/** @internal */
export const problemAnswer = (
  status: number,
  url: string,
  detail: string,
): Effect.Effect<HttpServerResponse.HttpServerResponse> =>
  problemOf(status, url, Option.some(detail)).pipe(
    Effect.map((found) => problemResponse(found, {})),
  );

/** @hime5 plover.problem-details.unauthorized */
const UNAUTHORIZED = 401;

/** @hime5 plover.problem-details.forbidden */
const FORBIDDEN = 403;

/** @hime5 plover.problem-details.defect */
const DEFECT = 500;

/** @hime5 plover.problem-details.denials */
const DENIALS = {
  unauthenticated: { status: UNAUTHORIZED, detail: "Sign in to use this service" },
  forbidden: { status: FORBIDDEN, detail: "The signed-in person may not use this service" },
} as const;

/** @internal */
export const causeAnswer =
  (url: string) =>
  (cause: Cause.Cause<unknown>): Effect.Effect<HttpServerResponse.HttpServerResponse> =>
    cause.pipe(
      deniedOf,
      Option.match({
        onNone: () => problemAnswer(DEFECT, url, INTERNAL),
        onSome: ({ verdict }) =>
          problemAnswer(DENIALS[verdict].status, url, DENIALS[verdict].detail),
      }),
    );
