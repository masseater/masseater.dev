import { Effect, Option } from "effect";
import { expect, test } from "vite-plus/test";

import { launchBrowser } from "#/launch-browser.ts";

import { openContext } from "./open-context.ts";
import { tauriMockScript } from "./tauri-mock.ts";

/** @hime5 monkey-test.open-context.test.dev-server */
const DEV_SERVER = "http://localhost:1420";

/** @hime5 monkey-test.open-context.test.unknown-path */
const UNKNOWN_PATH = { status: 404, contentType: "text/html", body: "Not Found" };

/** @hime5 monkey-test.open-context.test.export-logs */
const EXPORT_LOGS = `fetch(
  window.__TAURI_INTERNALS__.convertFileSrc("", "otlp") + "v1/logs",
  { method: "POST", body: "{}" },
).then(({ status }) => status)`;

/** @hime5 monkey-test.open-context.test.answered */
const ANSWERED = 204;

/** @hime5 monkey-test.open-context.test.timeout-milliseconds */
const TIMEOUT_MILLISECONDS = 60_000;

test(
  "the logs a desktop screen exports go to its native side and not to the dev server",
  () =>
    Effect.gen(function* exported() {
      const browser = yield* launchBrowser;
      const context = yield* openContext({
        browser,
        setup: {
          origin: DEV_SERVER,
          bearer: Option.none(),
          init: Option.some(tauriMockScript),
        },
      });
      yield* Effect.promise(() =>
        context.route(`${DEV_SERVER}/**`, (route) => route.fulfill(UNKNOWN_PATH)),
      );
      const page = yield* Effect.promise(() => context.newPage());
      yield* Effect.promise(() => page.goto(DEV_SERVER));
      const status = yield* Effect.promise(() => page.evaluate(EXPORT_LOGS));

      expect(status).toBe(ANSWERED);
    }).pipe(Effect.scoped, Effect.runPromise),
  TIMEOUT_MILLISECONDS,
);
