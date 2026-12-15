import {
  DATA_DIR,
  DayViews,
  Meta,
  Platform,
  Shard,
  Table,
  YOUTUBE_RETENTION_DAYS,
  dayPath,
  metaPath,
  shardPath,
  tablePath,
} from "@masseater.dev/nimado";
import type { PlatformName } from "@masseater.dev/nimado";
import { Array as Arr, DateTime, Effect, FileSystem, Option, Path, pipe } from "effect";

import {
  NICO_FILE,
  TODAY,
  YOUTUBE_FILE,
  jstDate,
  loadCatalog,
  loadDay,
  loadDays,
  loadViews,
  removeDays,
  saveDay,
} from "#/catalog/index.ts";
import { writeJson } from "#/files.ts";

import { dayOf, measureSongs, shardsOf, tableOf } from "./publish.ts";
import type { Measured, States } from "./publish.ts";

const PLATFORMS: readonly PlatformName[] = [Platform.enums.nico, Platform.enums.youtube];

/** @hime5 nimado-collect.publish-command.output */
export interface Output {
  readonly state: string;
  readonly out: string;
}

const FILES: Readonly<Record<PlatformName, string>> = {
  [Platform.enums.nico]: NICO_FILE,
  [Platform.enums.youtube]: YOUTUBE_FILE,
};

const daysOf = (state: string, platform: PlatformName): ReturnType<typeof loadDays> =>
  loadDays({ state, file: FILES[platform] });

const writeDays = Effect.fn("publish.days.write")(function* writeDaysOf({
  state,
  songs,
  date,
}: Readonly<{ state: string; songs: readonly Measured[]; date: string }>) {
  yield* pipe(
    PLATFORMS,
    Arr.map((platform) => [platform, dayOf(platform)(songs)] as const),
    Arr.filter(([, views]) => Arr.isReadonlyArrayNonEmpty(views)),
    (items) =>
      Effect.forEach(
        items,
        ([platform, views]) => saveDay({ state, file: FILES[platform], date, views }),
        { concurrency: 1 },
      ),
  );
});

const expireYoutube = Effect.fn("publish.days.expire")(function* expireOldYoutube(state: string) {
  const oldest = yield* jstDate(-YOUTUBE_RETENTION_DAYS);
  const days = yield* daysOf(state, Platform.enums.youtube);
  yield* removeDays({
    state,
    file: YOUTUBE_FILE,
    dates: pipe(
      days,
      Arr.filter((day) => day < oldest),
    ),
  });
});

const copyDay = Effect.fn("publish.day.copy")(function* copyDayTo({
  state,
  out,
  platform,
  date,
}: Output & Readonly<{ platform: PlatformName; date: string }>) {
  const path = yield* Path.Path;
  const views = yield* loadDay({ state, file: FILES[platform], date });
  yield* Option.match(views, {
    onNone: () => Effect.void,
    onSome: (value) =>
      writeJson({ codec: DayViews, file: path.join(out, dayPath({ platform, date })), value }),
  });
});

const copyDays = Effect.fn("publish.days.copy")(function* copyDaysTo({ state, out }: Output) {
  const fileSystem = yield* FileSystem.FileSystem;
  const path = yield* Path.Path;
  yield* fileSystem.remove(path.join(out, DATA_DIR), { recursive: true, force: true });
  yield* Effect.forEach(
    PLATFORMS,
    (platform) =>
      daysOf(state, platform).pipe(
        Effect.flatMap((dates) =>
          Effect.forEach(dates, (date) => copyDay({ state, out, platform, date }), {
            concurrency: 1,
          }),
        ),
      ),
    { concurrency: 1 },
  );
});

const writeSongs = Effect.fn("publish.songs")(function* writeSongsTo({
  out,
  songs,
  states,
}: Readonly<{ out: string; songs: readonly Measured[]; states: States }>) {
  const path = yield* Path.Path;
  yield* Effect.forEach(
    shardsOf({ songs, states }),
    ([shard, details]) =>
      writeJson({ codec: Shard, file: path.join(out, shardPath(shard)), value: details }),
    { concurrency: 1 },
  );
  yield* writeJson({ codec: Table, file: path.join(out, tablePath), value: tableOf(songs) });
});

const writeMeta = Effect.fn("publish.meta")(function* writeMetaTo({
  state,
  out,
  songs,
  catalogComplete,
}: Output & Readonly<{ songs: number; catalogComplete: boolean }>) {
  const path = yield* Path.Path;
  const now = yield* DateTime.now;
  const nico = yield* daysOf(state, Platform.enums.nico);
  const youtube = yield* daysOf(state, Platform.enums.youtube);
  yield* writeJson({
    codec: Meta,
    file: path.join(out, metaPath),
    value: {
      generatedAt: DateTime.formatIso(now),
      songs,
      catalogComplete,
      days: { nico, youtube },
    },
  });
});

const loadStates = Effect.fn("publish.states")(function* loadStatesOf(state: string) {
  const nico = yield* loadViews({ state, file: NICO_FILE });
  const youtube = yield* loadViews({ state, file: YOUTUBE_FILE });
  const states: States = { nico, youtube };
  return states;
});

/** @internal */
export const publish = Effect.fn("command.publish")(function* publishSite({ state, out }: Output) {
  const catalog = yield* loadCatalog(state);
  const states = yield* loadStates(state);
  const songs = measureSongs({ songs: catalog.songs, states });
  const date = yield* jstDate(TODAY);
  yield* writeDays({ state, songs, date });
  yield* expireYoutube(state);
  yield* copyDays({ state, out });
  yield* writeSongs({ out, songs, states });
  const catalogComplete = Option.isNone(catalog.crawl.next);
  yield* writeMeta({ state, out, songs: songs.length, catalogComplete });
});
