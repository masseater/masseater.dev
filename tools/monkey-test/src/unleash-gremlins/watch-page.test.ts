import { Array as Arr, Effect, Stream, pipe } from "effect";
import { expect, test } from "vite-plus/test";

import { launchBrowser } from "#/launch-browser.ts";

import { observationsOf } from "./observation-log.ts";
import type { LogItem } from "./observation-log.ts";
import { watchPageLog } from "./watch-page.ts";

/** @hime5 monkey-test.watch-page.test.origin */
const ORIGIN = "https://own.test";

/** @hime5 monkey-test.watch-page.test.policy */
const POLICY = "style-src 'self'; img-src 'self'";

/** @hime5 monkey-test.watch-page.test.pages */
const PAGES: Readonly<Record<string, string>> = {
  [`${ORIGIN}/`]: `<style>b{}</style><iframe src="https://foreign.test/"></iframe>`,
  "https://foreign.test/": "<style>i{}</style>",
};

/** @hime5 monkey-test.watch-page.test.closing-block */
const CLOSING_BLOCK = "img-src data";

/** @hime5 monkey-test.watch-page.test.timeout-milliseconds */
const TIMEOUT_MILLISECONDS = 60_000;

const blockedIn = (items: readonly LogItem[]): readonly string[] =>
  pipe(
    observationsOf(items),
    Arr.filter(({ source }) => source === "blocked"),
    Arr.map(({ text }) => text),
  );

test(
  "what the policy of the site blocks in its own pages is logged, and what a page of another site blocks is not",
  () =>
    Effect.gen(function* watched() {
      const browser = yield* launchBrowser;
      const page = yield* Effect.promise(() => browser.newPage());
      yield* Effect.promise(() =>
        page.route("**/*", (route) =>
          route.fulfill({
            contentType: "text/html",
            headers: { "content-security-policy": POLICY },
            body: PAGES[route.request().url()] ?? "",
          }),
        ),
      );
      const log = yield* watchPageLog({ page, origin: ORIGIN });
      yield* Effect.promise(() => page.goto(`${ORIGIN}/`));
      yield* Effect.promise(() =>
        page.evaluate(`document.body.append(Object.assign(new Image(), { src: "data:,x" }))`),
      );
      const items = yield* Stream.fromQueue(log).pipe(
        Stream.takeUntil((item) => pipe(blockedIn([item]), Arr.contains(CLOSING_BLOCK))),
        Stream.runCollect,
      );

      expect(blockedIn(items)).toStrictEqual(["style-src-elem inline", CLOSING_BLOCK]);
    }).pipe(Effect.scoped, Effect.runPromise),
  TIMEOUT_MILLISECONDS,
);
