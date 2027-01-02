import { promisify } from "node:util";
import { zstdDecompress } from "node:zlib";

import { layer as nodeServices } from "@effect/platform-node/NodeServices";
import { layer } from "@effect/vitest";
import { CONVERSATIONS_PATH } from "@masseater.dev/watashi-protocol";
import {
  Array as Arr,
  Clock,
  ConfigProvider,
  Effect,
  FileSystem,
  Option,
  Path,
  Record as Rec,
  Stdio,
  Stream,
  String as Str,
  pipe,
  Ref,
} from "effect";
import { Command } from "effect/cli";
import { HttpClient, HttpClientRequest, Headers, UrlParams, HttpClientResponse } from "effect/http";
import { expect } from "vite-plus/test";

import { watashi } from "./cli.ts";

const charOf =
  (alphabet: string) =>
  (value: number): string =>
    Option.getOrElse(Str.charAt(value % alphabet.length)(alphabet), () => "");

const pick =
  (alphabet: string) =>
  (length: number): string =>
    pipe(
      [...crypto.getRandomValues(new Uint32Array(length))],
      Arr.map(charOf(alphabet)),
      Arr.join(""),
    );

/** @hime5 watashi.hook.test.mixed-tail */
const MIXED_TAIL = "Aa0";

const mixed =
  (alphabet: string) =>
  (length: number): string =>
    `${pick(alphabet)(length - MIXED_TAIL.length)}${MIXED_TAIL}`;

/** @hime5 watashi.hook.test.alnum */
const ALNUM = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789";

/** @hime5 watashi.hook.test.github-pat */
const GITHUB_PAT = 36;

const githubToken = (): string => `ghp_${mixed(ALNUM)(GITHUB_PAT)}`;

/** @hime5 watashi.hook.test.objects-type */
type Objects = Readonly<Record<string, string>>;

/** @hime5 watashi.hook.test.recorded */
type Recorded = Readonly<{
  method: string;
  path: string;
  authorization: string;
  client: string;
}>;

/** @hime5 watashi.hook.test.query */
type Query = Readonly<Record<string, string>>;

/** @hime5 watashi.hook.test.support-stored */
type Stored = Readonly<{ start: number; end: number; body: string; query: Query }>;

/** @hime5 watashi.hook.test.fake-watashi */
type FakeWatashi = Readonly<{
  client: HttpClient.HttpClient;
  count: (method: string) => number;
  requests: () => readonly Recorded[];
  chunksOf: (key: string) => readonly Stored[];
  text: (key: string) => string;
  firstQuery: (key: string) => (name: string) => Option.Option<string>;
  conflictOnce: Effect.Effect<void>;
}>;

/** @hime5 watashi.hook.test.state */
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

/** @hime5 watashi.hook.test.objects */
const OBJECTS = "/objects/";

/** @hime5 watashi.hook.test.not-found */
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

/** @hime5 watashi.hook.test.no-requests */
const NO_REQUESTS = 0;

/** @hime5 watashi.hook.test.nothing-committed */
const NOTHING_COMMITTED = 0;

const committedIn = (state: State, key: string): number =>
  pipe(
    Arr.last(chunksIn(state)(key)),
    Option.map((chunk) => chunk.end),
    Option.getOrElse(() => NOTHING_COMMITTED),
  );

const field = (query: Query, name: string): string =>
  Option.getOrElse(Rec.get(query, name), () => "");

const keyOfFakeWatashi = (query: Query): string =>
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

/** @hime5 watashi.hook.test.conflict */
const CONFLICT = 409;

const stored = (state: State, query: Query, body: string): readonly [Response, State] => {
  const key = keyOfFakeWatashi(query);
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
      Effect.map((state) => committedIn(state, keyOfFakeWatashi(query))),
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

/** @hime5 watashi.hook.test.env */
type Env = Readonly<Record<string, string>>;

/** @hime5 watashi.hook.test.setup-type */
type Setup = Readonly<{ root: string; transcript: string; base: Env; server: FakeWatashi }>;

/** @hime5 watashi.hook.test.session */
const SESSION = "d2ecb348-3cde-4a66-93b9-6229842073a9";

/** @hime5 watashi.hook.test.client-id */
const CLIENT_ID = "client.access";

/** @hime5 watashi.hook.test.client-secret */
const CLIENT_SECRET = "client-secret";

/** @hime5 watashi.hook.test.subagent */
const SUBAGENT = "agent-abc";

/** @hime5 watashi.hook.test.put-count */
const PUT_COUNT = 2;

/** @hime5 watashi.hook.test.get-count */
const GET_COUNT = 2;

/** @hime5 watashi.hook.test.without-service */
const WITHOUT_SERVICE: Env = { MCP_ACCESS_CLIENT_ID: "", MCP_ACCESS_CLIENT_SECRET: "" };

/** @hime5 watashi.hook.test.encoder */
const encoder = new TextEncoder();

const lineOf = (id: string, extra = ""): string =>
  `{"type":"user","uuid":"u${id}","message":"m${id}${extra}"}\n`;

const keyOf = (file = SESSION): string => `claude-code/${SESSION}/${file}`;

/** @hime5 watashi.hook.test.setup */
const setup = Effect.gen(function* prepare() {
  const fs = yield* FileSystem.FileSystem;
  const path = yield* Path.Path;
  const root = yield* fs.makeTempDirectoryScoped({ prefix: "watashi-" });
  const transcript = path.join(root, "projects", `${SESSION}.jsonl`);
  yield* fs.makeDirectory(path.dirname(transcript), { recursive: true });
  yield* fs.writeFileString(transcript, "");
  const base: Env = {
    WATASHI_HOME: path.join(root, "home"),
    WATASHI_URL: "https://watashi.test",
    WATASHI_SEND_CONVERSATIONS: "1",
    MCP_ACCESS_CLIENT_ID: CLIENT_ID,
    MCP_ACCESS_CLIENT_SECRET: CLIENT_SECRET,
  };
  const prepared: Setup = { root, transcript, base, server: fakeWatashi() };
  return prepared;
});

const append = Effect.fnUntraced(function* appendTo(test: Setup, text: string) {
  const fs = yield* FileSystem.FileSystem;
  yield* fs.writeFileString(test.transcript, text, { flag: "a" });
});

const stop = Effect.fnUntraced(function* runStop(test: Setup, env: Env) {
  const stdio = yield* Stdio.Stdio;
  const input = `{"session_id":"${SESSION}","transcript_path":"${test.transcript}","cwd":"/home/user","hook_event_name":"Stop","stop_hook_active":false}`;
  const merged = pipe({ ...test.base, ...env }, Rec.filter(Str.isNonEmpty));
  const provider = ConfigProvider.fromEnv({ env: merged });
  const stdin = Stream.make(encoder.encode(input));
  yield* Command.runWith(watashi, { version: "test" })(["hook", "stop"]).pipe(
    Effect.provideService(Stdio.Stdio, { ...stdio, stdin }),
    Effect.provideService(ConfigProvider.ConfigProvider, provider),
    Effect.provideService(HttpClient.HttpClient, test.server.client),
  );
});

/** @hime5 watashi.hook.test.sends-complete-lines */
const sendsCompleteLines = Effect.gen(function* partial() {
  const test = yield* setup;
  yield* append(test, `${lineOf("1")}${lineOf("2")}{"type":"user","uuid":"u3"`);
  yield* stop(test, {});

  expect(test.server.text(keyOf())).toBe(`${lineOf("1")}${lineOf("2")}`);

  yield* append(test, ',"message":"m3"}\n');
  yield* stop(test, {});

  expect(test.server.text(keyOf())).toBe(`${lineOf("1")}${lineOf("2")}${lineOf("3")}`);
  expect(test.server.count("PUT")).toBe(PUT_COUNT);

  const authorized = pipe(
    test.server.requests(),
    Arr.every((request) => request.client === `${CLIENT_ID}:${CLIENT_SECRET}`),
  );

  expect(authorized).toBe(true);
}).pipe(Effect.scoped);

/** @hime5 watashi.hook.test.masks-secrets */
const masksSecrets = Effect.gen(function* masks() {
  const test = yield* setup;
  const secret = githubToken();
  const line = lineOf("1", ` ${secret}`);
  yield* append(test, line);
  yield* stop(test, {});

  expect(test.server.text(keyOf())).toContain("[REDACTED:betterleaks/github-pat]");
  expect(test.server.text(keyOf())).not.toContain(secret);

  const query = test.server.firstQuery(keyOf());
  const lineBytes = String(encoder.encode(line).length);

  expect([query("redactions"), query("start"), query("end")]).toStrictEqual([
    Option.some("1"),
    Option.some("0"),
    Option.some(lineBytes),
  ]);
}).pipe(Effect.scoped);

/** @hime5 watashi.hook.test.resumes-from-server */
const resumesFromServer = Effect.gen(function* resumes() {
  const fs = yield* FileSystem.FileSystem;
  const path = yield* Path.Path;
  const test = yield* setup;
  yield* append(test, `${lineOf("1")}${lineOf("2")}`);
  yield* stop(test, {});
  yield* fs.remove(path.join(test.root, "home", "offsets.db"));
  yield* append(test, lineOf("3"));
  yield* stop(test, {});

  expect(test.server.text(keyOf())).toBe(`${lineOf("1")}${lineOf("2")}${lineOf("3")}`);
  expect(test.server.count("GET")).toBe(GET_COUNT);
}).pipe(Effect.scoped);

/** @hime5 watashi.hook.test.realigns */
const realigns = Effect.gen(function* realign() {
  const test = yield* setup;
  yield* append(test, lineOf("1"));
  yield* test.server.conflictOnce;
  yield* stop(test, {});

  expect(test.server.text(keyOf())).toBe(lineOf("1"));
}).pipe(Effect.scoped);

/** @hime5 watashi.hook.test.sends-subagents */
const sendsSubagents = Effect.gen(function* subagents() {
  const fs = yield* FileSystem.FileSystem;
  const path = yield* Path.Path;
  const test = yield* setup;
  yield* append(test, lineOf("1"));
  const agent = path.join(path.dirname(test.transcript), SESSION, "subagents", `${SUBAGENT}.jsonl`);
  yield* fs.makeDirectory(path.dirname(agent), { recursive: true });
  yield* fs.writeFileString(agent, lineOf("9"));
  yield* stop(test, {});

  expect(test.server.text(keyOf(`subagents/${SUBAGENT}`))).toBe(lineOf("9"));
}).pipe(Effect.scoped);

/** @hime5 watashi.hook.test.adds-metadata */
const addsMetadata = Effect.gen(function* metadata() {
  const test = yield* setup;
  yield* append(test, lineOf("1"));
  yield* stop(test, { CLAUDE_CODE_REMOTE: "true", CLAUDE_CODE_REMOTE_SESSION_ID: "cse_1" });
  const query = test.server.firstQuery(keyOf());

  expect([query("source"), query("cwd"), query("remoteSession")]).toStrictEqual([
    Option.some("claude-code-cloud"),
    Option.some("/home/user"),
    Option.some("cse_1"),
  ]);
}).pipe(Effect.scoped);

/** @hime5 watashi.hook.test.respects-opt-out */
const respectsOptOut = Effect.gen(function* disabled() {
  const test = yield* setup;
  yield* append(test, lineOf("1"));
  yield* stop(test, { WATASHI_SEND_CONVERSATIONS: "0" });

  expect(test.server.requests()).toHaveLength(NO_REQUESTS);
}).pipe(Effect.scoped);

/** @hime5 watashi.hook.test.needs-login */
const needsLogin = Effect.gen(function* anonymous() {
  const test = yield* setup;
  yield* append(test, lineOf("1"));
  yield* stop(test, WITHOUT_SERVICE);

  expect(test.server.requests()).toHaveLength(NO_REQUESTS);
}).pipe(Effect.scoped);

/** @hime5 watashi.hook.test.needs-transcript */
const needsTranscript = Effect.gen(function* unrecorded() {
  const fs = yield* FileSystem.FileSystem;
  const path = yield* Path.Path;
  const test = yield* setup;
  yield* stop({ ...test, transcript: "" }, {});
  const logged = yield* fs.exists(path.join(test.root, "home", "hook.log"));

  expect(test.server.requests()).toHaveLength(NO_REQUESTS);
  expect(logged).toBe(false);
}).pipe(Effect.scoped);

/** @hime5 watashi.hook.test.hour */
const HOUR = 3_600_000;

const loggedIn = Effect.fnUntraced(function* writeLogin(test: Setup) {
  const fs = yield* FileSystem.FileSystem;
  const path = yield* Path.Path;
  const home = path.join(test.root, "home");
  const now = yield* Clock.currentTimeMillis;
  const credentials = `{"tokenEndpoint":"https://watashi.test/token","clientId":"cli","resource":"https://watashi.test","accessToken":"access","expiresAt":${String(now + HOUR)}}`;
  yield* fs.makeDirectory(home, { recursive: true });
  yield* fs.writeFileString(path.join(home, "oauth.json"), credentials);
  return home;
});

const pushesOf = (server: FakeWatashi): readonly string[] =>
  pipe(
    server.requests(),
    Arr.filter((request) => request.method === "PUT"),
    Arr.map((request) => request.authorization),
  );

/** @hime5 watashi.hook.test.stored */
const STORED = { "mcp-access-client-id": "stored.access", "mcp-access-client-secret": "stored" };

/** @hime5 watashi.hook.test.cloudflare */
const CLOUDFLARE: Env = { CLOUDFLARE_ACCOUNT_ID: "account", CLOUDFLARE_API_TOKEN: "cloudflare" };

const servicePushesOf = (server: FakeWatashi): readonly string[] =>
  pipe(
    server.requests(),
    Arr.filter((request) => request.method === "PUT"),
    Arr.map((request) => request.client),
  );

/** @hime5 watashi.hook.test.uses-stored-token */
const usesStoredToken = Effect.gen(function* usingStoredToken() {
  const test = { ...(yield* setup), server: fakeWatashi(STORED) };
  yield* append(test, lineOf("1"));
  yield* stop(test, { ...WITHOUT_SERVICE, ...CLOUDFLARE });

  expect(servicePushesOf(test.server)).toStrictEqual(["stored.access:stored"]);
  expect(
    pipe(
      test.server.requests(),
      Arr.filter((request) => Str.includes("/r2/buckets/")(request.path)),
      Arr.map((request) => request.authorization),
    ),
  ).toStrictEqual(["Bearer cloudflare", "Bearer cloudflare"]);
}).pipe(Effect.scoped);

/** @hime5 watashi.hook.test.uses-login */
const usesLogin = Effect.gen(function* login() {
  const test = yield* setup;
  yield* loggedIn(test);
  yield* append(test, lineOf("1"));
  yield* stop(test, WITHOUT_SERVICE);

  expect(pushesOf(test.server)).toStrictEqual(["Bearer access"]);
}).pipe(Effect.scoped);

layer(nodeServices)("hook stop sends what grew", (it) => {
  it.effect(
    "sends only complete lines and leaves a half-written line for later",
    () => sendsCompleteLines,
  );

  it.effect("masks secrets before sending", () => masksSecrets);

  it.effect(
    "continues from the server's offset when the local record is gone",
    () => resumesFromServer,
  );

  it.effect("realigns with the server when the offsets disagree", () => realigns);

  it.effect("sends subagent transcripts as their own files", () => sendsSubagents);

  it.effect("adds the source, the cwd and the cloud session", () => addsMetadata);

  it.effect("does nothing unless sending is allowed", () => respectsOptOut);

  it.effect("does nothing in a client that gives no transcript", () => needsTranscript);
});

layer(nodeServices)("hook stop signs in", (it) => {
  it.effect("does nothing without a login", () => needsLogin);

  it.effect("sends with the login's access token without a service token", () => usesLogin);

  it.effect(
    "reads the service token from the agent bucket when only Cloudflare is configured",
    () => usesStoredToken,
  );
});
