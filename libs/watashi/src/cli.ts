import { Console, Effect, Layer, Logger } from "effect";
import { Command } from "effect/cli";
import { ChildProcessSpawner } from "effect/process";

import { forgetCredentials, login } from "#/authenticate-user/index.ts";
import { openBrowser } from "#/browser.ts";
import { conversationCommand, hookCommand, maskCommand } from "#/commands/index.ts";
import { settings } from "#/config/index.ts";

/** @hime5 watashi.cli.login-command */
const loginCommand = Command.make("login", {}, () =>
  Effect.gen(function* signIn() {
    const current = yield* settings;
    const spawner = yield* ChildProcessSpawner.ChildProcessSpawner;
    yield* login({
      home: current.home,
      baseUrl: current.url,
      announce: (url) => Console.error(`ブラウザで開いてログインする:\n${url}`),
      open: (url) =>
        openBrowser(url).pipe(
          Effect.provideService(ChildProcessSpawner.ChildProcessSpawner, spawner),
        ),
    });
    yield* Console.log("ログインした。");
  }),
).pipe(Command.withDescription("ブラウザで watashi にログインする"));

/** @hime5 watashi.cli.logout-command */
const logoutCommand = Command.make("logout", {}, () =>
  settings.pipe(
    Effect.flatMap((current) => forgetCredentials(current.home)),
    Effect.andThen(Console.log("ログインを消した。")),
  ),
).pipe(Command.withDescription("保存したログインを消す"));

/**
 * @hime5 watashi.cli.watashi
 * @internal
 */
export const watashi = Command.make("watashi").pipe(
  Command.withDescription(
    "watashi（watashi.masseater.dev）の CLI。環境変数は WATASHI_SEND_CONVERSATIONS・WATASHI_URL・WATASHI_HOME・MCP_ACCESS_CLIENT_ID・MCP_ACCESS_CLIENT_SECRET",
  ),
  Command.withSubcommands([
    loginCommand,
    logoutCommand,
    conversationCommand,
    maskCommand,
    hookCommand,
  ]),
  Command.provide(Layer.succeed(Logger.LogToStderr, true)),
);
