import { isServing } from "@r_masseater/quinvaro";
import { Duration, Effect, Fiber, Schema } from "effect";
import { HttpClient } from "effect/http";
import { ChildProcess } from "effect/process";

import { plainText } from "#/plain-text.ts";
import type { DesktopApp } from "#/unleash-gremlins/tauri-config.ts";

const taggedError = Schema.TaggedError;

export class DevServerDown extends taggedError<DevServerDown, { readonly brand: unique symbol }>()(
  "DevServerDown",
  { message: Schema.String },
) {}

/** @hime5 monkey-test.start-dev-server.start-timeout-seconds */
const START_TIMEOUT_SECONDS = 180;

/** @hime5 monkey-test.start-dev-server.poll-seconds */
const POLL_SECONDS = 1;

/** @hime5 monkey-test.start-dev-server.kill-after-seconds */
const KILL_AFTER_SECONDS = 2;

/** @hime5 monkey-test.start-dev-server.start */
export type Start = Readonly<{ app: DesktopApp; env: Readonly<Record<string, string>> }>;

const processOf = ({ app, env }: Start): ChildProcess.Command =>
  ChildProcess.make("vp", ["exec", "--", "sh", "-c", `exec ${app.command}`], {
    cwd: app.dir,
    env,
    extendEnv: false,
    stdin: "ignore",
    forceKillAfter: Duration.seconds(KILL_AFTER_SECONDS),
  });

/** @internal */
export const startDevServer = Effect.fn(function* startDevServer(start: Start) {
  const client = yield* HttpClient.HttpClient;
  const server = yield* processOf(start);
  const output = yield* server.all.pipe(plainText, Effect.forkScoped);
  const serving = yield* Effect.raceFirst(
    isServing(client.get(start.app.url), {
      timeout: Duration.seconds(START_TIMEOUT_SECONDS),
      poll: Duration.seconds(POLL_SECONDS),
    }),
    Effect.as(server.exitCode, false),
  );
  if (serving) {
    return yield* Effect.void;
  }
  yield* Effect.ignore(server.kill(), { log: "Warn" });
  const message = `the dev server did not start: ${yield* Fiber.join(output)}`;
  return yield* DevServerDown.make({ message });
});
