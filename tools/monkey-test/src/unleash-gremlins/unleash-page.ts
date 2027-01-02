import { Array as Arr, Duration, Effect, Option, Queue, Schema, pipe } from "effect";
import type { Page } from "playwright";

import { inBrowser } from "#/browser.ts";
import { findingOf } from "#/finding/index.ts";
import type { Finding } from "#/finding/index.ts";
import { hordeScript } from "#/unleash-gremlins/horde-script.ts";
import { observationsOf } from "#/unleash-gremlins/observation-log.ts";
import type { LogItem } from "#/unleash-gremlins/observation-log.ts";
import { findingsOfObservations } from "#/unleash-gremlins/observation.ts";
import type { Surface } from "#/unleash-gremlins/observation.ts";
import { brokenPreviews } from "#/unleash-gremlins/preview-images.ts";

import { PHASE } from "./observation.ts";
import { linksScript } from "./page-scripts/index.ts";

/** @hime5 monkey-test.unleash-page.load-timeout-seconds */
const LOAD_TIMEOUT_SECONDS = 30;

/** @hime5 monkey-test.unleash-page.settle-seconds */
const SETTLE_SECONDS = 2;

/** @hime5 monkey-test.unleash-page.chunks */
const CHUNKS = 4;

/** @hime5 monkey-test.unleash-page.actions-per-chunk */
const ACTIONS_PER_CHUNK = 100;

/** @hime5 monkey-test.unleash-page.bad-status */
const BAD_STATUS = 400;

/** @hime5 monkey-test.unleash-page.horde-timeout-seconds */
const HORDE_TIMEOUT_SECONDS = 120;

/** @hime5 monkey-test.unleash-page.links */
const Links = Schema.Array(Schema.String);

/** @hime5 monkey-test.unleash-page.page-run */
export type PageRun = Readonly<{
  surface: Surface;
  page: Page;
  log: Queue.Queue<LogItem>;
  url: string;
  seed: number;
}>;

const entered = (run: PageRun): Effect.Effect<Option.Option<Finding>> =>
  inBrowser(() =>
    run.page.goto(run.url, {
      waitUntil: "load",
      timeout: Duration.toMillis(Duration.seconds(LOAD_TIMEOUT_SECONDS)),
    }),
  ).pipe(
    Effect.match({
      onFailure: (error) =>
        Option.some(
          findingOf({ kind: `${run.surface}-load`, target: run.url, detail: String(error) }),
        ),
      onSuccess: (response) =>
        pipe(
          Option.fromNullishOr(response),
          Option.filter((loaded) => loaded.status() >= BAD_STATUS),
          Option.map((loaded) =>
            findingOf({
              kind: `${run.surface}-load`,
              target: run.url,
              detail: `status ${String(loaded.status())}`,
            }),
          ),
        ),
    }),
  );

const chunk = Effect.fn(function* chunk(run: PageRun, index: number): Effect.fn.Return<void> {
  yield* Queue.offer(run.log, { _tag: "phase", phase: PHASE.monkey });
  yield* inBrowser(() =>
    run.page.evaluate(hordeScript({ seed: run.seed + index, actions: ACTIONS_PER_CHUNK })),
  ).pipe(Effect.timeout(Duration.seconds(HORDE_TIMEOUT_SECONDS)), Effect.ignore({ log: "Warn" }));
  yield* inBrowser(() => run.page.waitForLoadState("load")).pipe(Effect.ignore({ log: "Warn" }));
  yield* Queue.offer(run.log, { _tag: "phase", phase: PHASE.load });
  yield* Effect.sleep(Duration.seconds(SETTLE_SECONDS));
});

const settled = (run: PageRun): Effect.Effect<readonly Finding[]> =>
  Queue.clear(run.log).pipe(
    Effect.map((items) =>
      findingsOfObservations({
        surface: run.surface,
        target: run.url,
        observations: observationsOf(items),
      }),
    ),
  );

const unleashPage = Effect.fn(function* unleashPage(run: PageRun) {
  yield* Queue.offer(run.log, { _tag: "phase", phase: PHASE.load });
  const loadFailure = yield* entered(run);
  yield* Effect.sleep(Duration.seconds(SETTLE_SECONDS));
  const previews = yield* brokenPreviews(run);
  yield* Effect.forEach(
    Arr.makeBy(CHUNKS, (index) => index),
    (index) => chunk(run, index),
    {
      concurrency: 1,
    },
  );
  const observed = yield* settled(run);
  return [...Option.toArray(loadFailure), ...previews, ...observed];
});

const linksOf = (page: Page): Effect.Effect<readonly string[]> =>
  inBrowser(() => page.evaluate(linksScript)).pipe(
    Effect.flatMap(Schema.decodeUnknownEffect(Links)),
    Effect.tapError((failure) => Effect.logWarning("links.unreadable", failure)),
    Effect.orElseSucceed((): readonly string[] => []),
  );

/** @internal */
export const unleashOnPage = unleashPage;

/** @internal */
export const linksOnPage = linksOf;
