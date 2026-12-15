import { YOUTUBE_RETENTION_DAYS } from "@masseater.dev/nimado";
import { Array as Arr, Cause, Config, Console, Effect, Option, Schema } from "effect";
import { Flag } from "effect/cli";

import { NICO_FILE, YOUTUBE_FILE, jstDate, loadCatalog, saveCatalog } from "#/catalog/index.ts";
import {
  NICO_BATCH,
  fetchNicoViews,
  YOUTUBE_BATCH,
  fetchYoutubeViews,
} from "#/fetch-views/index.ts";
import { refresh, videosOf } from "#/refresh-views/index.ts";
import { updateCatalog, activityPage, songPage } from "#/update-catalog/index.ts";

/** @hime5 nimado-collect.commands.vocadb-requests */
const VOCADB_REQUESTS = 900;

/** @hime5 nimado-collect.commands.nico-requests */
const NICO_REQUESTS = 5000;

/** @hime5 nimado-collect.commands.youtube-units */
const YOUTUBE_UNITS = 9000;

/** @hime5 nimado-collect.commands.checkpoint-requests */
const CHECKPOINT_REQUESTS = 100;

/** @hime5 nimado-collect.commands.epoch */
const EPOCH = "0000-00-00";

/**
 * @hime5 nimado-collect.commands.state-flag
 * @internal
 */
export const stateFlag = Flag.String("state").pipe(Flag.withDefault(".state"));

const collectCatalog = Effect.fn("collect.catalog")(function* collectCatalog(state: string) {
  const catalog = yield* loadCatalog(state);
  yield* updateCatalog({
    catalog,
    budget: VOCADB_REQUESTS,
    checkpoint: CHECKPOINT_REQUESTS,
    source: { songs: songPage, activity: activityPage },
    save: Effect.fn("command.catalog.save")(function* saveProgress(updated) {
      yield* saveCatalog({ state, catalog: updated });
      yield* Console.log(
        `catalog: ${updated.songs.length.toString()} 曲、次の位置 ${String(Option.getOrNull(updated.crawl.next))}`,
      );
    }),
  });
});
const collectNico = Effect.fn("collect.nico")(function* collectNico(state: string) {
  const catalog = yield* loadCatalog(state);
  yield* refresh({
    state,
    file: NICO_FILE,
    ids: videosOf({ catalog, pick: ({ nico }) => nico }),
    budget: NICO_REQUESTS * NICO_BATCH,
    batch: NICO_BATCH,
    checkpoint: CHECKPOINT_REQUESTS,
    since: EPOCH,
    lookup: fetchNicoViews,
  });
});

const collectYoutube = Effect.fn("collect.youtube")(function* collectYoutube(state: string) {
  const key = yield* Config.option(Config.Redacted("YOUTUBE_API_KEY"));
  if (Option.isNone(key)) {
    return yield* Console.log("youtube: YOUTUBE_API_KEY が無いので取得しない");
  }
  const catalog = yield* loadCatalog(state);
  const since = yield* jstDate(-YOUTUBE_RETENTION_DAYS);
  return yield* refresh({
    state,
    file: YOUTUBE_FILE,
    ids: videosOf({ catalog, pick: ({ youtube }) => youtube }),
    budget: YOUTUBE_UNITS * YOUTUBE_BATCH,
    batch: YOUTUBE_BATCH,
    checkpoint: CHECKPOINT_REQUESTS,
    since,
    lookup: (ids) => fetchYoutubeViews({ key: key.value, ids }),
  });
});

/** @hime5 nimado-collect.commands.tagged-error */
const taggedError = Schema.TaggedError;

export class CollectFailed extends taggedError<CollectFailed, { readonly brand: unique symbol }>()(
  "CollectFailed",
  { failed: Schema.Array(Schema.String) },
) {}

const tolerate =
  (name: string) =>
  <Value, Failure, Requirements>(
    collect: Effect.Effect<Value, Failure, Requirements>,
  ): Effect.Effect<Option.Option<string>, never, Requirements> =>
    collect.pipe(
      Effect.as(Option.none<string>()),
      Effect.catchCause((cause) =>
        Console.error(`${name} failed\n${Cause.pretty(cause)}`).pipe(Effect.as(Option.some(name))),
      ),
    );

/** @internal */
export const collectAll = Effect.fn("collect.all")(function* collectAll(state: string) {
  const outcomes = yield* Effect.all(
    [
      tolerate("catalog")(collectCatalog(state)),
      tolerate("nico")(collectNico(state)),
      tolerate("youtube")(collectYoutube(state)),
    ],
    { concurrency: 1 },
  );
  yield* Effect.succeed(Arr.getSomes(outcomes)).pipe(
    Effect.filterOrFail(
      (failed) => Arr.isReadonlyArrayEmpty(failed),
      (failed) => CollectFailed.make({ failed }),
    ),
  );
});
