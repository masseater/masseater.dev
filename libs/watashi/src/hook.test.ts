import { layer as nodeServices } from "@effect/platform-node/NodeServices";
import { layer } from "@effect/vitest";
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
} from "effect";
import { Command } from "effect/cli";
import { HttpClient } from "effect/http";
import { expect } from "vite-plus/test";

import { githubToken } from "#/fake-secrets.test.support.ts";
import { fakeWatashi } from "#/fake-watashi.test.support.ts";
import type { FakeWatashi } from "#/fake-watashi.test.support.ts";

import { watashi } from "./cli.ts";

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

/** @hime5 watashi.hook.test.none */
const NONE = 0;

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

  expect(test.server.text(keyOf())).toMatch(/\[REDACTED:github-pat\]/u);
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
  yield* fs.remove(path.join(test.root, "home", "offsets"), { recursive: true });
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

  expect(test.server.requests()).toHaveLength(NONE);
}).pipe(Effect.scoped);

/** @hime5 watashi.hook.test.needs-login */
const needsLogin = Effect.gen(function* anonymous() {
  const test = yield* setup;
  yield* append(test, lineOf("1"));
  yield* stop(test, WITHOUT_SERVICE);

  expect(test.server.requests()).toHaveLength(NONE);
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
const usesStoredToken = Effect.gen(function* stored() {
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

  it.effect("does nothing without a login", () => needsLogin);

  it.effect("sends with the login's access token without a service token", () => usesLogin);

  it.effect(
    "reads the service token from the agent bucket when only Cloudflare is configured",
    () => usesStoredToken,
  );
});
