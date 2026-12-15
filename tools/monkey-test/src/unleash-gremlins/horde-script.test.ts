import { createRequire } from "node:module";

import { Effect } from "effect";
import { expect, test } from "vite-plus/test";

import { launchBrowser } from "#/browser.ts";
import { hordeScript } from "#/unleash-gremlins/horde-script.ts";

/** @hime5 monkey-test.horde-script.test.gremlins */
const GREMLINS = createRequire(import.meta.url).resolve("gremlins.js/dist/gremlins.min.js");

/** @hime5 monkey-test.horde-script.test.origin */
const ORIGIN = "https://trusted-types.test/";

/** @hime5 monkey-test.horde-script.test.page */
const PAGE = "<!doctype html><title>t</title><input><textarea></textarea><button>b</button>";

/** @hime5 monkey-test.horde-script.test.timeout-milliseconds */
const TIMEOUT_MILLISECONDS = 60_000;

/** @hime5 monkey-test.horde-script.test.policy */
const POLICY = "require-trusted-types-for 'script'; trusted-types 'none'";

test(
  "the horde writes nothing into a page that refuses HTML strings, so every error it reports is the page's own",
  () =>
    Effect.gen(function* horde() {
      const browser = yield* launchBrowser;
      const page = yield* Effect.promise(() => browser.newPage());
      const errors: string[] = [];
      page.on("pageerror", (error) => errors.push(error.message));
      page.on("console", (message) => {
        if (message.type() === "error") {
          errors.push(message.text());
        }
      });
      yield* Effect.promise(() =>
        page.route(ORIGIN, (route) =>
          route.fulfill({
            contentType: "text/html",
            headers: { "content-security-policy": POLICY },
            body: PAGE,
          }),
        ),
      );
      yield* Effect.promise(() => page.addInitScript({ path: GREMLINS }));
      yield* Effect.promise(() => page.goto(ORIGIN));
      yield* Effect.promise(() => page.evaluate(hordeScript({ seed: 1, actions: 20 })));

      expect(errors).toStrictEqual([]);
    }).pipe(Effect.scoped, Effect.runPromise),
  TIMEOUT_MILLISECONDS,
);
