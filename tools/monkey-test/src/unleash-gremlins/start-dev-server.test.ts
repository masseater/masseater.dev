import { layer as nodeServices } from "@effect/platform-node/NodeServices";
import { layer } from "@effect/vitest";
import { Boolean as Bool, Effect, Exit, FileSystem, Path } from "effect";
import { HttpClient, HttpClientResponse } from "effect/http";
import { expect } from "vite-plus/test";

import { passedEnv } from "#/process-env.ts";
import type { DesktopApp } from "#/unleash-gremlins/tauri-config.ts";

import { startDevServer } from "./start-dev-server.ts";

/** @hime5 monkey-test.start-dev-server.test.tool */
const TOOL = "desk-dev";

/** @hime5 monkey-test.start-dev-server.test.bin */
const BIN = "node_modules/.bin";

/** @hime5 monkey-test.start-dev-server.test.executable */
const EXECUTABLE = 0o755;

/** @hime5 monkey-test.start-dev-server.test.ready */
const READY = "ready";

/** @hime5 monkey-test.start-dev-server.test.ok */
const OK = 200;

/** @hime5 monkey-test.start-dev-server.test.unavailable */
const UNAVAILABLE = 503;

/** @hime5 monkey-test.start-dev-server.test.reason */
const REASON = "Expected vite-plus-core 2, but found 1";

const appWith = Effect.fn(function* appWith(script: string) {
  const fs = yield* FileSystem.FileSystem;
  const path = yield* Path.Path;
  const dir = yield* fs.makeTempDirectoryScoped({ prefix: "monkey-app-" });
  const tool = path.join(dir, BIN, TOOL);
  yield* fs.makeDirectory(path.dirname(tool), { recursive: true });
  yield* fs.writeFileString(path.join(dir, "package.json"), "{}");
  yield* fs.writeFileString(tool, `#!/bin/sh\n${script}\n`);
  yield* fs.chmod(tool, EXECUTABLE);
  return { name: "desk", dir, command: TOOL, url: "http://localhost:1420" };
});

const started = Effect.fn(function* started(app: DesktopApp) {
  const fs = yield* FileSystem.FileSystem;
  const path = yield* Path.Path;
  const client = HttpClient.make((request) =>
    fs.exists(path.join(app.dir, READY)).pipe(
      Effect.map(Bool.match({ onTrue: () => OK, onFalse: () => UNAVAILABLE })),
      Effect.map((status) => HttpClientResponse.fromWeb(request, new Response(READY, { status }))),
      Effect.orDie,
    ),
  );
  return yield* startDevServer({ app, env: yield* passedEnv }).pipe(
    Effect.provideService(HttpClient.HttpClient, client),
  );
});

layer(nodeServices, { excludeTestServices: true })("startDevServer", (it) => {
  it.effect("runs the command with the tools of the app itself", () =>
    Effect.gen(function* served() {
      const app = yield* appWith(`touch ${READY}\nexec sleep 60`);

      const exit = yield* Effect.exit(started(app));

      expect(exit).toStrictEqual(Exit.void);
    }),
  );

  it.effect("tells what the command printed when it ends without serving", () =>
    Effect.gen(function* ended() {
      const app = yield* appWith(`echo "${REASON}" >&2\nexit 1`);

      const { message } = yield* Effect.flip(started(app));

      expect(message).toContain(REASON);
    }),
  );
});
