import { Array as Arr, Boolean as Bool, Effect, pipe } from "effect";
import type { Browser, Page } from "playwright";

import { inBrowser } from "#/browser.ts";
import { openContext } from "#/unleash-gremlins/open-context.ts";
import { pagesOf } from "#/unleash-gremlins/pages.ts";
import type { Target } from "#/unleash-gremlins/targets.ts";
import { linksOnPage, unleashOnPage } from "#/unleash-gremlins/unleash-page.ts";
import { watchPageLog } from "#/unleash-gremlins/watch-page.ts";

/** @hime5 monkey-test.browse-origin.seeds-per-page */
const SEEDS_PER_PAGE = 10;

const discovered = (
  input: Readonly<{ page: Page; target: Target }>,
): Effect.Effect<readonly string[]> =>
  Bool.match(input.target.discover, {
    onTrue: () =>
      inBrowser(() => input.page.goto(`${input.target.origin}/`)).pipe(
        Effect.andThen(linksOnPage(input.page)),
        Effect.orElseSucceed((): readonly string[] => []),
      ),
    onFalse: () => Effect.succeed([]),
  });

const browsed = Effect.fn(function* browsed(input: Readonly<{ browser: Browser; target: Target }>) {
  const { target } = input;
  const context = yield* openContext({
    browser: input.browser,
    setup: { origin: target.origin, bearer: target.bearer, init: target.init },
  });
  const page = yield* inBrowser(() => context.newPage());
  const log = yield* watchPageLog({ page, origin: target.origin });
  const hrefs = yield* discovered({ page, target });
  const found = yield* Effect.forEach(
    pagesOf({ origin: target.origin, hrefs }),
    (url, index) =>
      unleashOnPage({
        surface: target.surface,
        page,
        log,
        url,
        seed: target.seed + index * SEEDS_PER_PAGE,
      }),
    { concurrency: 1 },
  );
  return pipe(found, Arr.flatten);
});

/** @internal */
export const browseOrigin = browsed;
