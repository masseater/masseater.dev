import { Effect, String as Str, Number as Num } from "effect";
import type { Schema } from "effect";
import { HttpClient, HttpClientRequest, HttpClientResponse } from "effect/http";

import { WatashiFailed, REASON } from "#/errors.ts";
import type { JsonError } from "#/errors.ts";

/**
 * @hime5 watashi.http-json.decodable
 * @internal
 */
export type Decodable = Schema.Constraint & { readonly DecodingServices: never };

/** @internal */
export type Expect<Shape extends Decodable> = Readonly<{ url: string; schema: Shape }>;

/** @hime5 watashi.http-json.start */
const START = 0;

/** @hime5 watashi.http-json.shown-body */
const SHOWN_BODY = 500;

/** @hime5 watashi.http-json.ok-first */
const OK_FIRST = 200;

/** @hime5 watashi.http-json.ok-last */
const OK_LAST = 299;

const unexpected =
  (url: string) =>
  (response: HttpClientResponse.HttpClientResponse): Effect.Effect<never, JsonError> =>
    response.text.pipe(
      Effect.flatMap((body) =>
        Effect.fail(
          WatashiFailed.make({
            reason: REASON.api,
            message: `${url} responded ${String(response.status)}: ${Str.slice(START, SHOWN_BODY)(body)}`,
          }),
        ),
      ),
    );

/** @internal */
export const okBody =
  <Shape extends Decodable>(expected: Expect<Shape>) =>
  (response: HttpClientResponse.HttpClientResponse): Effect.Effect<Shape["Type"], JsonError> => {
    if (Num.between(response.status, { minimum: OK_FIRST, maximum: OK_LAST })) {
      return HttpClientResponse.schemaBodyJson(expected.schema)(response);
    }
    return unexpected(expected.url)(response);
  };

/** @internal */
export const getJson = <Shape extends Decodable>(
  expected: Expect<Shape>,
): Effect.Effect<Shape["Type"], JsonError, HttpClient.HttpClient> =>
  HttpClient.get(expected.url, { acceptJson: true }).pipe(Effect.flatMap(okBody(expected)));

/** @internal */
export const postForm = <Shape extends Decodable>(
  request: Expect<Shape> & Readonly<{ form: Readonly<Record<string, string>> }>,
): Effect.Effect<Shape["Type"], JsonError, HttpClient.HttpClient> => {
  const post = HttpClientRequest.post(request.url, { acceptJson: true }).pipe(
    HttpClientRequest.bodyUrlParams(request.form),
  );
  return HttpClient.execute(post).pipe(Effect.flatMap(okBody(request)));
};

/** @internal */
export const postJson = <Shape extends Decodable>(
  request: Expect<Shape> & Readonly<{ body: unknown }>,
): Effect.Effect<Shape["Type"], JsonError, HttpClient.HttpClient> =>
  HttpClientRequest.post(request.url, { acceptJson: true }).pipe(
    HttpClientRequest.bodyJson(request.body),
    Effect.flatMap(HttpClient.execute),
    Effect.flatMap(okBody(request)),
  );
