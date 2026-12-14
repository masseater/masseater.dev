import { expect, it } from "@effect/vitest";
import type { GameStateType } from "@masseater.dev/sts2-protocol";
import { McpServer, createMcpHandler } from "@modelcontextprotocol/server";
import { Array as Arr, Effect, Option, Schema, String as Str, pipe, Context, Ref } from "effect";
import { HttpClient, HttpClientRequest, HttpClientResponse } from "effect/http";

import type { Output } from "#/api/index.ts";

import { Vm } from "./api/index.ts";
import MAIN_MENU from "./main-menu.json";
import { registerTools } from "./tools.ts";

/** @hime5 sts2-mcp.tools.test.scene */
type Scene = Readonly<{
  states: readonly GameStateType[];
  guest: Output | ((script: string) => Output);
  failState: boolean;
}>;

/** @hime5 sts2-mcp.tools.test.sent */
type Sent = Readonly<{ method: string; url: string; body: string }>;

/** @hime5 sts2-mcp.tools.test.fake */
type Fake = Readonly<{
  states: readonly GameStateType[];
  served: number;
  sent: readonly Sent[];
  scripts: readonly string[];
  tunnels: readonly number[];
}>;

/** @hime5 sts2-mcp.tools.test.fake-game */
type FakeGame = Readonly<{
  context: Context.Context<Vm | HttpClient.HttpClient>;
  now: () => Fake;
}>;

const gameState = (overrides: Partial<GameStateType> = {}): GameStateType => ({
  ...MAIN_MENU,
  ...overrides,
});

const bodyOf = (request: HttpClientRequest.HttpClientRequest): Effect.Effect<string> =>
  HttpClientRequest.toWeb(request).pipe(
    Effect.flatMap((web) => Effect.promise(() => web.text())),
    Effect.orDie,
  );

/** @hime5 sts2-mcp.tools.test.server-error */
const SERVER_ERROR = 500;

/** @hime5 sts2-mcp.tools.test.next */
const NEXT = 1;

const nextState = (fake: Fake): GameStateType =>
  pipe(
    Arr.get(fake.states, fake.served),
    Option.orElse(() => Arr.last(fake.states)),
    Option.getOrElse(() => gameState()),
  );

/** @hime5 sts2-mcp.tools.test.ok */
const OK = 200;

const answer = (
  ref: Ref.Ref<Fake>,
  scene: Scene,
  request: HttpClientRequest.HttpClientRequest,
): Effect.Effect<Response> =>
  Effect.gen(function* answerRequest() {
    const body = yield* bodyOf(request);
    const sent = { method: request.method, url: request.url, body };
    const fake = yield* Ref.updateAndGet(ref, (current) => ({
      ...current,
      sent: [...current.sent, sent],
    }));
    const path = new URL(request.url).pathname;
    if (path === "/action") {
      return Response.json({ ok: true, message: "done" });
    }
    if (scene.failState) {
      return new Response("bridge failed", { status: SERVER_ERROR });
    }
    yield* Ref.update(ref, (current) => ({ ...current, served: current.served + NEXT }));
    return Response.json(nextState(fake), { status: OK });
  });

const outputOf = (guest: Scene["guest"], script: string): Output => {
  if (typeof guest === "function") {
    return guest(script);
  }
  return guest;
};

/** @hime5 sts2-mcp.tools.test.png-bytes */
const PNG_BYTES = new TextEncoder().encode("PNG");

const fakeGame = (scene: Partial<Scene> = {}): FakeGame => {
  const full: Scene = {
    states: [gameState()],
    guest: { exitCode: 0, output: "RESULT={}" },
    failState: false,
    ...scene,
  };
  const ref = Ref.makeUnsafe<Fake>({
    states: full.states,
    served: 0,
    sent: [],
    scripts: [],
    tunnels: [],
  });
  const client = HttpClient.make((request) =>
    answer(ref, full, request).pipe(
      Effect.map((response) => HttpClientResponse.fromWeb(request, response)),
    ),
  );
  const vm = Vm.of({
    guest: (script) =>
      Ref.update(ref, (current) => ({ ...current, scripts: [...current.scripts, script] })).pipe(
        Effect.as(outputOf(full.guest, script)),
      ),
    desktopScreenshot: Effect.succeed(PNG_BYTES),
    openTunnel: (instances) =>
      Ref.update(ref, (current) => ({ ...current, tunnels: [...current.tunnels, instances] })),
  });
  return {
    context: Context.make(Vm, vm).pipe(Context.add(HttpClient.HttpClient, client)),
    now: () => Ref.getUnsafe(ref),
  };
};

/** @hime5 sts2-mcp.tools.test.call */
type Call = Readonly<{ name: string; arguments: Readonly<Record<string, unknown>> }>;

/** @hime5 sts2-mcp.tools.test.outcome */
type Outcome = Readonly<{ isError: boolean; text: string; kinds: readonly string[] }>;

/** @hime5 sts2-mcp.tools.test.content */
const Content = Schema.Struct({
  type: Schema.String,
  text: Schema.optionalKey(Schema.String),
  data: Schema.optionalKey(Schema.String),
});

/** @hime5 sts2-mcp.tools.test.call-result */
const CallResult = Schema.Struct({
  content: Schema.Array(Content),
  isError: Schema.optionalKey(Schema.Boolean),
});

const decodeResult = Schema.decodeEffect(
  Schema.fromJsonString(Schema.Struct({ result: CallResult })),
);

const encodeJson = Schema.encodeEffect(Schema.fromJsonString(Schema.Unknown));

/** @hime5 sts2-mcp.tools.test.data-prefix */
const DATA_PREFIX = "data: ";

/** @hime5 sts2-mcp.tools.test.host-port */
const HOST_PORT = 47_100;

/** @hime5 sts2-mcp.tools.test.second-port */
const SECOND_PORT = 47_101;

/** @hime5 sts2-mcp.tools.test.one-instance */
const ONE_INSTANCE = 1;

/** @hime5 sts2-mcp.tools.test.two-instances */
const TWO_INSTANCES = 2;

/** @hime5 sts2-mcp.tools.test.failed */
const FAILED = 1;

/** @hime5 sts2-mcp.tools.test.play-first-card */
const PLAY_FIRST_CARD = { _tag: "play_card", card: 0, target: 2 } as const;

/** @hime5 sts2-mcp.tools.test.settling */
const SETTLING = [
  gameState({ busy: true, frame: 1 }),
  gameState({ scene: "NCombat", frame: 2 }),
  gameState({ scene: "NCombat", frame: 3 }),
];

const callTool = (game: FakeGame, call: Call): Effect.Effect<Outcome> =>
  Effect.gen(function* callToolOnce() {
    const body = yield* encodeJson({ jsonrpc: "2.0", id: 1, method: "tools/call", params: call });
    const response = yield* Effect.promise(() =>
      createMcpHandler(() =>
        registerTools(Effect.runPromiseWith(game.context))(
          new McpServer({ name: "sts2", version: "0.0.0" }),
        ),
      ).fetch(
        new Request("http://localhost/mcp", {
          method: "POST",
          headers: {
            "content-type": "application/json",
            accept: "application/json, text/event-stream",
          },
          body,
        }),
      ),
    );
    const text = yield* Effect.promise(() => response.text());
    const json = pipe(
      Arr.fromIterable(Str.linesIterator(text)),
      Arr.findFirst(Str.startsWith(DATA_PREFIX)),
      Option.map((line) => Str.slice(DATA_PREFIX.length)(line)),
      Option.filter(Str.isNonEmpty),
      Option.getOrElse(() => text),
    );
    const { result } = yield* decodeResult(json);
    return {
      isError: result.isError ?? false,
      kinds: pipe(
        result.content,
        Arr.map((item) => item.type),
      ),
      text: pipe(
        result.content,
        Arr.map((item) => item.text ?? ""),
        Arr.join("\n"),
      ),
    };
  }).pipe(Effect.orDie);

it.live("sts2_state はトンネルを開いてホストのブリッジの状態を返す", () =>
  Effect.gen(function* readsState() {
    const game = fakeGame({ states: [gameState({ scene: "NRun" })] });
    const { isError, text } = yield* callTool(game, { name: "sts2_state", arguments: {} });

    expect(isError).toBe(false);
    expect(text).toContain('"scene":"NRun"');
    expect(game.now().tunnels).toStrictEqual([ONE_INSTANCE]);

    const [request] = game.now().sent;

    expect(request).toMatchObject({ url: `http://127.0.0.1:${String(HOST_PORT)}/state` });
  }),
);

it.live("sts2_act は操作を送り、画面が落ち着くまで待ってから状態を返す", () =>
  Effect.gen(function* acts() {
    const game = fakeGame({ states: SETTLING });
    const { isError, text } = yield* callTool(game, {
      name: "sts2_act",
      arguments: { instance: ONE_INSTANCE, action: PLAY_FIRST_CARD },
    });

    expect(isError).toBe(false);
    expect(text).toMatch(/"message":"done".*"scene":"NCombat"/su);

    const [action, ...polls] = game.now().sent;

    expect(action).toMatchObject({
      url: `http://127.0.0.1:${String(SECOND_PORT)}/action`,
      body: '{"_tag":"play_card","card":0,"target":2}',
    });
    expect(polls.length).toBeGreaterThanOrEqual(game.now().states.length);
    expect(game.now().tunnels).toStrictEqual([TWO_INSTANCES]);
  }),
);

/** @hime5 sts2-mcp.tools.test.not-built */
const NOT_BUILT = 'INSTALLED={"sha":"abc","mods":["Sample"]}\nWANTED=abc';

const guestFor =
  (inspected: string, rest: Output) =>
  (script: string): Output => {
    if (Str.includes("INSTALLED=")(script)) {
      return { exitCode: 0, output: inspected };
    }
    return rest;
  };

/** @hime5 sts2-mcp.tools.test.launched */
const LAUNCHED: Output = { exitCode: 0, output: "launched" };

it.live("sts2_start はビルド済みと同じ ref と mod なら作り直さずに起動し、インスタンスを返す", () =>
  Effect.gen(function* startsWithoutBuild() {
    const game = fakeGame({ guest: guestFor(NOT_BUILT, LAUNCHED) });
    const { isError, text } = yield* callTool(game, {
      name: "sts2_start",
      arguments: { ref: "main", mods: ["Sample"], instances: TWO_INSTANCES },
    });

    expect(isError).toBe(false);
    expect(text).toContain('"deployed":false');

    const [, launch, ...others] = game.now().scripts;

    expect(launch).toContain("-Instances 2 -Mods 'Sample' -SkipBuild");
    expect(others).toStrictEqual([]);
    expect(game.now().tunnels).toStrictEqual([TWO_INSTANCES]);
  }),
);

it.live("sts2_start は ref が違うときだけビルドしてから起動し、入れた ref と mod を記録する", () =>
  Effect.gen(function* startsWithBuild() {
    const game = fakeGame({
      guest: guestFor('INSTALLED={"sha":"abc","mods":[]}\nWANTED=def', LAUNCHED),
    });
    const { isError, text } = yield* callTool(game, {
      name: "sts2_start",
      arguments: { ref: "claude/topic", mods: ["Sample"] },
    });

    expect(isError).toBe(false);
    expect(text).toContain('"deployed":true');

    const [inspect, deploy, launch] = game.now().scripts;

    expect(inspect).toContain("fetch --quiet origin 'claude/topic'");
    expect(deploy).toContain("-BridgeBasePort 47100 -JoinClientIdBase 999 -Instances 1");
    expect(deploy).toContain("-NoLaunch");
    expect(deploy).toContain("deployed.json");
    expect(launch).toContain("-Mods 'Sample' -SkipBuild");
  }),
);

it.live("sts2_start は何も入っていない VM では main をビルドしてから起動する", () =>
  Effect.gen(function* startsFresh() {
    const game = fakeGame({ guest: guestFor("WANTED=", LAUNCHED) });
    yield* callTool(game, { name: "sts2_start", arguments: {} });
    const [, deploy] = game.now().scripts;

    expect(deploy).toContain("fetch --quiet origin 'main'");
  }),
);

it.live("sts2_start は mod だけが違うときは入っている版のまま作り直す", () =>
  Effect.gen(function* rebuildsForMods() {
    const game = fakeGame({ guest: guestFor(NOT_BUILT, LAUNCHED) });
    yield* callTool(game, { name: "sts2_start", arguments: { mods: ["Other"] } });
    const [, deploy] = game.now().scripts;

    expect(deploy).toContain("fetch --quiet origin 'abc'");
    expect(deploy).toContain("-Mods 'Other'");
  }),
);

it.live("sts2_start はビルドが失敗したらトンネルを開かずに出力を返す", () =>
  Effect.gen(function* failsBuild() {
    const game = fakeGame({
      guest: guestFor("WANTED=", { exitCode: FAILED, output: "build failed" }),
    });
    const { isError, text } = yield* callTool(game, { name: "sts2_start", arguments: {} });

    expect(isError).toBe(true);
    expect(text).toContain("build failed");
    expect(game.now().tunnels).toStrictEqual([]);
  }),
);

it.live("ブリッジが失敗を返したら isError の結果にする", () =>
  Effect.gen(function* bridgeFails() {
    const game = fakeGame({ failState: true });
    const { isError } = yield* callTool(game, { name: "sts2_state", arguments: {} });

    expect(isError).toBe(true);
  }),
);

it.live("sts2_screenshot は instance を省くとデスクトップ全体を、渡すとそのウィンドウを返す", () =>
  Effect.gen(function* capturesBoth() {
    const game = fakeGame();
    const desktop = yield* callTool(game, { name: "sts2_screenshot", arguments: {} });

    expect(desktop.kinds).toStrictEqual(["image"]);
    expect(game.now().tunnels).toStrictEqual([]);

    const window = yield* callTool(game, {
      name: "sts2_screenshot",
      arguments: { instance: ONE_INSTANCE },
    });

    expect(window.kinds).toStrictEqual(["image"]);
    expect(game.now().tunnels).toStrictEqual([TWO_INSTANCES]);
  }),
);
