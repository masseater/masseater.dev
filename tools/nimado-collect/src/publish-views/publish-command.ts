import {
  DATA_DIR,
  DayViews,
  Meta,
  Platform,
  Shard,
  Table,
  YOUTUBE_RETENTION_DAYS,
  dayPath,
  daysDir,
  metaPath,
  shardPath,
  tablePath,
} from "@masseater.dev/nimado";
import type { PlatformName } from "@masseater.dev/nimado";
import {
  Array as Arr,
  DateTime,
  Effect,
  FileSystem,
  Option,
  Path,
  String as Str,
  pipe,
} from "effect";

import {
  NICO_FILE,
  TODAY,
  YOUTUBE_FILE,
  jstDate,
  loadCatalog,
  loadViews,
} from "#/catalog/index.ts";
import { writeJson } from "#/files.ts";

import { dayOf, measureSongs, shardsOf, tableOf } from "./publish.ts";
import type { Measured, States } from "./publish.ts";

/** @hime5 nimado-collect.publish-command.date-start */
const DATE_START = 0;

/** @hime5 nimado-collect.publish-command.date-length */
const DATE_LENGTH = 10;

const PLATFORMS: readonly PlatformName[] = [Platform.enums.nico, Platform.enums.youtube];

/** @hime5 nimado-collect.publish-command.output */
export interface Output {
  readonly state: string;
  readonly out: string;
}

const listDays = Effect.fn("publish.days.list")(function* listDaysIn(dir: string) {
  const fileSystem = yield* FileSystem.FileSystem;
  const exists = yield* fileSystem.exists(dir);
  if (!exists) {
    return [];
  }
  const entries = yield* fileSystem.readDirectory(dir);
  return pipe(
    entries,
    Arr.filter(Str.endsWith(".json")),
    Arr.map(Str.slice(DATE_START, DATE_LENGTH)),
    Arr.sortWith((day) => day, Str.Order),
  );
});

const writeDays = Effect.fn("publish.days.write")(function* writeDaysOf({
  state,
  songs,
  date,
}: Readonly<{ state: string; songs: readonly Measured[]; date: string }>) {
  const path = yield* Path.Path;
  yield* pipe(
    PLATFORMS,
    Arr.map((platform) => [platform, dayOf(platform)(songs)] as const),
    Arr.filter(([, views]) => Arr.isReadonlyArrayNonEmpty(views)),
    (items) =>
      Effect.forEach(
        items,
        ([platform, views]) =>
          writeJson({
            codec: DayViews,
            file: path.join(state, dayPath({ platform, date })),
            value: views,
          }),
        { concurrency: 1 },
      ),
  );
});

const expireYoutube = Effect.fn("publish.days.expire")(function* expireOldYoutube(state: string) {
  const fileSystem = yield* FileSystem.FileSystem;
  const path = yield* Path.Path;
  const oldest = yield* jstDate(-YOUTUBE_RETENTION_DAYS);
  const days = yield* listDays(path.join(state, daysDir(Platform.enums.youtube)));
  yield* pipe(
    days,
    Arr.filter((day) => day < oldest),
    (items) =>
      Effect.forEach(
        items,
        (date) =>
          fileSystem.remove(path.join(state, dayPath({ platform: Platform.enums.youtube, date }))),
        { concurrency: 1 },
      ),
  );
});

const copyDays = Effect.fn("publish.days.copy")(function* copyDaysTo({ state, out }: Output) {
  const fileSystem = yield* FileSystem.FileSystem;
  const path = yield* Path.Path;
  yield* fileSystem.remove(path.join(out, DATA_DIR), { recursive: true, force: true });
  yield* pipe(
    PLATFORMS,
    Effect.filter((platform) => fileSystem.exists(path.join(state, daysDir(platform)))),
    Effect.flatMap((items) =>
      Effect.forEach(
        items,
        (platform) => {
          const from = path.join(state, daysDir(platform));
          const to = path.join(out, daysDir(platform));
          return fileSystem
            .makeDirectory(path.dirname(to), { recursive: true })
            .pipe(Effect.andThen(fileSystem.copy(from, to)));
        },
        { concurrency: 1 },
      ),
    ),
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
  const nico = yield* listDays(path.join(state, daysDir(Platform.enums.nico)));
  const youtube = yield* listDays(path.join(state, daysDir(Platform.enums.youtube)));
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
