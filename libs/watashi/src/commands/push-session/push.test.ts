import { promisify } from "node:util";
import { zstdDecompress } from "node:zlib";

import { layer as nodeServices } from "@effect/platform-node/NodeServices";
import { layer } from "@effect/vitest";
import { CONVERSATIONS_PATH } from "@masseater.dev/watashi-protocol";
import {
  Array as Arr,
  Effect,
  FileSystem,
  Path,
  Redacted,
  String as Str,
  pipe,
  Option,
  Ref,
  Record as Rec,
} from "effect";
import { HttpClient, HttpClientRequest, Headers, UrlParams, HttpClientResponse } from "effect/http";
import { expect } from "vite-plus/test";

import { asWatashi } from "#/api/index.ts";

import { pushFile } from "./push.ts";
import type { PushTarget } from "./push.ts";

/** @hime5 watashi.push.test.query */
type Query = Readonly<Record<string, string>>;

/** @hime5 watashi.push.test.stored */
type Stored = Readonly<{ start: number; end: number; body: string; query: Query }>;

const endsWithNewline = (chunk: Stored): boolean => Str.endsWith("\n")(chunk.body);

/** @hime5 watashi.push.test.objects-type */
type Objects = Readonly<Record<string, string>>;

/** @hime5 watashi.push.test.recorded */
type Recorded = Readonly<{
  method: string;
  path: string;
  authorization: string;
  client: string;
}>;

/** @hime5 watashi.push.test.fake-watashi */
type FakeWatashi = Readonly<{
  client: HttpClient.HttpClient;
  count: (method: string) => number;
  requests: () => readonly Recorded[];
  chunksOf: (key: string) => readonly Stored[];
  text: (key: string) => string;
  firstQuery: (key: string) => (name: string) => Option.Option<string>;
  conflictOnce: Effect.Effect<void>;
}>;

/** @hime5 watashi.push.test.state */
type State = Readonly<{
  requests: readonly Recorded[];
  chunks: Readonly<Record<string, readonly Stored[]>>;
  conflictNext: boolean;
}>;

const chunksIn =
  (state: State) =>
  (key: string): readonly Stored[] =>
    Option.getOrElse(Rec.get(state.chunks, key), () => []);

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

/** @hime5 watashi.push.test.objects */
const OBJECTS = "/objects/";

/** @hime5 watashi.push.test.not-found */
const NOT_FOUND = 404;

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

const queryOf = (request: HttpClientRequest.HttpClientRequest): Query =>
  Rec.fromEntries(new URLSearchParams(UrlParams.toString(request.urlParams)));

/** @hime5 watashi.push.test.nothing-committed */
const NOTHING_COMMITTED = 0;

const committedIn = (state: State, key: string): number =>
  pipe(
    Arr.last(chunksIn(state)(key)),
    Option.map((chunk) => chunk.end),
    Option.getOrElse(() => NOTHING_COMMITTED),
  );

const field = (query: Query, name: string): string =>
  Option.getOrElse(Rec.get(query, name), () => "");

const keyOf = (query: Query): string =>
  `${field(query, "kind")}/${field(query, "session")}/${field(query, "file")}`;

const decompressed = promisify(zstdDecompress);

const unzstd = (bytes: Uint8Array): Effect.Effect<string> =>
  Effect.promise(() => decompressed(bytes)).pipe(
    Effect.map((plain) => new TextDecoder().decode(plain)),
  );

const bodyOf = (request: HttpClientRequest.HttpClientRequest): Effect.Effect<string> =>
  HttpClientRequest.toWeb(request).pipe(
    Effect.flatMap((web) => Effect.promise(() => web.bytes())),
    Effect.flatMap(unzstd),
    Effect.orDie,
  );

/** @hime5 watashi.push.test.conflict */
const CONFLICT = 409;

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

const fakeWatashi = (objects: Objects = {}): FakeWatashi => {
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

/** @hime5 watashi.push.test.session */
const SESSION = "d2ecb348-3cde-4a66-93b9-6229842073a9";

/** @hime5 watashi.push.test.key */
const KEY = `claude-code/${SESSION}/${SESSION}`;

/** @hime5 watashi.push.test.long-lines */
const LONG_LINES = 50;

/** @hime5 watashi.push.test.small-chunk */
const SMALL_CHUNK = 8192;

/** @hime5 watashi.push.test.min-chunks */
const MIN_CHUNKS = 5;

/** @hime5 watashi.push.test.padding-length */
const PADDING_LENGTH = 1000;

/** @hime5 watashi.push.test.first-line */
const FIRST_LINE = 1;

/** @hime5 watashi.push.test.padding */
const PADDING = Str.repeat(PADDING_LENGTH)("x");

/** @hime5 watashi.push.test.long-history */
const longHistory = pipe(
  Arr.range(FIRST_LINE, LONG_LINES),
  Arr.map((index) => `{"type":"user","uuid":"u${String(index)}","message":"${PADDING}"}\n`),
  Arr.join(""),
);

const targetOf = (path: string): PushTarget => ({
  kind: "claude-code",
  session: SESSION,
  file: SESSION,
  path,
  cwd: "",
  source: "claude-code-local",
  remoteSession: "",
});

/** @hime5 watashi.push.test.splits-at-lines */
const splitsAtLines = Effect.gen(function* splits() {
  const fs = yield* FileSystem.FileSystem;
  const path = yield* Path.Path;
  const root = yield* fs.makeTempDirectoryScoped({ prefix: "watashi-push-" });
  const transcript = path.join(root, `${SESSION}.jsonl`);
  yield* fs.writeFileString(transcript, longHistory);
  const server = fakeWatashi();
  const result = yield* pushFile({
    target: targetOf(transcript),
    detect: () => Effect.succeed([]),
    home: root,
    maxChunkBytes: SMALL_CHUNK,
  }).pipe(
    asWatashi({
      url: "https://watashi.test",
      credential: { kind: "bearer", token: Redacted.make("access") },
    }),
    Effect.provideService(HttpClient.HttpClient, server.client),
  );

  expect(result.chunks).toBeGreaterThan(MIN_CHUNKS);
  expect(pipe(server.chunksOf(KEY), Arr.every(endsWithNewline))).toBe(true);
  expect(server.text(KEY)).toBe(longHistory);
}).pipe(Effect.scoped);

layer(nodeServices)("pushFile", (it) => {
  it.effect("splits a long history at line boundaries", () => splitsAtLines);
});
