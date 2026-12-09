import { CONVERSATIONS_PATH } from "@masseater.dev/watashi-protocol";
import { Array as Arr, Effect, Option, Record as Rec, Ref, String as Str, pipe } from "effect";
import { Headers, HttpClient, HttpClientRequest, HttpClientResponse, UrlParams } from "effect/http";

/**
 * @hime5 watashi.fake-watashi.test.support.query
 * @internal
 */
export type Query = Readonly<Record<string, string>>;

/**
 * @hime5 watashi.fake-watashi.test.support.stored
 * @internal
 */
export type Stored = Readonly<{ start: number; end: number; body: string; query: Query }>;

/**
 * @hime5 watashi.fake-watashi.test.support.recorded
 * @internal
 */
export type Recorded = Readonly<{
  method: string;
  path: string;
  authorization: string;
  client: string;
}>;

/** @hime5 watashi.fake-watashi.test.support.state */
type State = Readonly<{
  requests: readonly Recorded[];
  chunks: Readonly<Record<string, readonly Stored[]>>;
  conflictNext: boolean;
}>;

/**
 * @hime5 watashi.fake-watashi.test.support.fake-watashi
 * @internal
 */
export type FakeWatashi = Readonly<{
  client: HttpClient.HttpClient;
  count: (method: string) => number;
  requests: () => readonly Recorded[];
  chunksOf: (key: string) => readonly Stored[];
  text: (key: string) => string;
  firstQuery: (key: string) => (name: string) => Option.Option<string>;
  conflictOnce: Effect.Effect<void>;
}>;

/** @hime5 watashi.fake-watashi.test.support.conflict */
const CONFLICT = 409;

/** @hime5 watashi.fake-watashi.test.support.not-found */
const NOT_FOUND = 404;

/** @hime5 watashi.fake-watashi.test.support.none */
const NONE = 0;

const queryOf = (request: HttpClientRequest.HttpClientRequest): Query =>
  Rec.fromEntries(new URLSearchParams(UrlParams.toString(request.urlParams)));

const gunzip = (bytes: Uint8Array): Effect.Effect<string> =>
  Effect.promise(() => {
    const blob = new Blob([new Uint8Array(bytes)]);
    return new Response(blob.stream().pipeThrough(new DecompressionStream("gzip"))).text();
  });

const bodyOf = (request: HttpClientRequest.HttpClientRequest): Effect.Effect<string> =>
  HttpClientRequest.toWeb(request).pipe(
    Effect.flatMap((web) => Effect.promise(() => web.bytes())),
    Effect.flatMap(gunzip),
    Effect.orDie,
  );

const field = (query: Query, name: string): string =>
  Option.getOrElse(Rec.get(query, name), () => "");

const keyOf = (query: Query): string =>
  `${field(query, "kind")}/${field(query, "session")}/${field(query, "file")}`;

const chunksIn =
  (state: State) =>
  (key: string): readonly Stored[] =>
    Option.getOrElse(Rec.get(state.chunks, key), () => []);

const committedIn = (state: State, key: string): number =>
  pipe(
    Arr.last(chunksIn(state)(key)),
    Option.map((chunk) => chunk.end),
    Option.getOrElse(() => NONE),
  );

const stored = (state: State, query: Query, body: string): readonly [Response, State] => {
  const key = keyOf(query);
  const start = Number(field(query, "start"));
  const expected = committedIn(state, key);
  if (state.conflictNext || start !== expected) {
    return [Response.json({ expected }, { status: CONFLICT }), { ...state, conflictNext: false }];
  }
  const end = Number(field(query, "end"));
  const chunks = { ...state.chunks, [key]: [...chunksIn(state)(key), { start, end, body, query }] };
  return [Response.json({ committed: end }), { ...state, chunks }];
};

const respond = (
  ref: Ref.Ref<State>,
  request: HttpClientRequest.HttpClientRequest,
): Effect.Effect<Response> => {
  const query = queryOf(request);
  if (request.method === "GET") {
    return Ref.get(ref).pipe(
      Effect.map((state) => committedIn(state, keyOf(query))),
      Effect.map((committed) => Response.json({ committed })),
    );
  }
  return bodyOf(request).pipe(
    Effect.flatMap((body) => Ref.modify(ref, (state) => stored(state, query, body))),
  );
};

const record = (
  ref: Ref.Ref<State>,
  request: HttpClientRequest.HttpClientRequest,
): Effect.Effect<string> => {
  const path = new URL(request.url).pathname;
  const header = (name: string): string =>
    Option.getOrElse(Headers.get(request.headers, name), () => "");
  const recorded = {
    method: request.method,
    path,
    authorization: header("authorization"),
    client: `${header("cf-access-client-id")}:${header("cf-access-client-secret")}`,
  };
  return Ref.update(ref, (state) => ({ ...state, requests: [...state.requests, recorded] })).pipe(
    Effect.as(path),
  );
};

/** @hime5 watashi.fake-watashi.test.support.objects */
const OBJECTS = "/objects/";

const objectIn =
  (objects: Objects) =>
  (path: string): Response =>
    pipe(
      Option.liftPredicate(path, Str.includes(OBJECTS)),
      Option.flatMap((matched) => Arr.last(Str.split(OBJECTS)(matched))),
      Option.flatMap((key) => Rec.get(objects, key)),
      Option.match({
        onNone: () => new Response("not found", { status: NOT_FOUND }),
        onSome: (text) => new Response(text),
      }),
    );

const clientOf = (ref: Ref.Ref<State>, objects: Objects): HttpClient.HttpClient =>
  HttpClient.make((request) =>
    record(ref, request).pipe(
      Effect.flatMap((path) => {
        if (path !== CONVERSATIONS_PATH) {
          return Effect.succeed(objectIn(objects)(path));
        }
        return respond(ref, request);
      }),
      Effect.map((response) => HttpClientResponse.fromWeb(request, response)),
    ),
  );

/**
 * @hime5 watashi.fake-watashi.test.support.objects-type
 * @internal
 */
export type Objects = Readonly<Record<string, string>>;

/** @internal */
export const fakeWatashi = (objects: Objects = {}): FakeWatashi => {
  const ref = Ref.makeUnsafe<State>({ requests: [], chunks: {}, conflictNext: false });
  const now = (): State => Ref.getUnsafe(ref);
  const chunksOf = (key: string): readonly Stored[] => chunksIn(now())(key);
  const firstQuery =
    (key: string) =>
    (name: string): Option.Option<string> =>
      Arr.head(chunksOf(key)).pipe(Option.flatMap((chunk) => Rec.get(chunk.query, name)));
  return {
    client: clientOf(ref, objects),
    count: (method) =>
      pipe(
        now().requests,
        Arr.filter((request) => request.method === method),
      ).length,
    requests: () => now().requests,
    chunksOf,
    text: (key) =>
      pipe(
        chunksOf(key),
        Arr.map((chunk) => chunk.body),
        Arr.join(""),
      ),
    firstQuery,
    conflictOnce: Ref.update(ref, (state) => ({ ...state, conflictNext: true })),
  };
};

/** @internal */
export const endsWithNewline = (chunk: Stored): boolean => Str.endsWith("\n")(chunk.body);
