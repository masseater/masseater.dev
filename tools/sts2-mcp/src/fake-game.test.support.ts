import type { GameStateType } from "@masseater.dev/sts2-protocol";
import { Array as Arr, Context, Effect, Option, Ref, pipe } from "effect";
import { HttpClient, HttpClientRequest, HttpClientResponse } from "effect/http";

import { Vm } from "#/api/index.ts";
import type { Output } from "#/api/index.ts";

import MAIN_MENU from "./main-menu.json" with { type: "json" };

/**
 * @hime5 sts2-mcp.fake-game.sent
 * @internal
 */
export type Sent = Readonly<{ method: string; url: string; body: string }>;

/**
 * @hime5 sts2-mcp.fake-game.fake
 * @internal
 */
export type Fake = Readonly<{
  states: readonly GameStateType[];
  served: number;
  sent: readonly Sent[];
  scripts: readonly string[];
  tunnels: readonly number[];
}>;

/**
 * @hime5 sts2-mcp.fake-game.scene
 * @internal
 */
export type Scene = Readonly<{
  states: readonly GameStateType[];
  guest: Output | ((script: string) => Output);
  failState: boolean;
}>;

/**
 * @hime5 sts2-mcp.fake-game.fake-game
 * @internal
 */
export type FakeGame = Readonly<{
  context: Context.Context<Vm | HttpClient.HttpClient>;
  now: () => Fake;
}>;

/** @hime5 sts2-mcp.fake-game.test.support.ok */
const OK = 200;

/** @hime5 sts2-mcp.fake-game.test.support.server-error */
const SERVER_ERROR = 500;

/** @hime5 sts2-mcp.fake-game.test.support.next */
const NEXT = 1;

/** @hime5 sts2-mcp.fake-game.test.support.png-bytes */
const PNG_BYTES = new TextEncoder().encode("PNG");

/** @internal */
export const gameState = (overrides: Partial<GameStateType> = {}): GameStateType => ({
  ...MAIN_MENU,
  ...overrides,
});

const outputOf = (guest: Scene["guest"], script: string): Output => {
  if (typeof guest === "function") {
    return guest(script);
  }
  return guest;
};

const bodyOf = (request: HttpClientRequest.HttpClientRequest): Effect.Effect<string> =>
  HttpClientRequest.toWeb(request).pipe(
    Effect.flatMap((web) => Effect.promise(() => web.text())),
    Effect.orDie,
  );

const nextState = (fake: Fake): GameStateType =>
  pipe(
    Arr.get(fake.states, fake.served),
    Option.orElse(() => Arr.last(fake.states)),
    Option.getOrElse(() => gameState()),
  );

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

/** @internal */
export const fakeGame = (scene: Partial<Scene> = {}): FakeGame => {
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
