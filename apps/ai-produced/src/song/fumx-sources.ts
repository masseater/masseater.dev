import type { FumxPlugin, Plugins } from "@masseater.dev/fumx-studio/plugin";
import type { Song as FumxSong } from "@r_masseater/fumx";
import {
  Array as Arr,
  Effect,
  ManagedRuntime,
  Option,
  Record as Rec,
  String as Str,
  pipe,
} from "effect";
import { FetchHttpClient, HttpClient } from "effect/http";

/** @hime5 ai-produced.fumx-sources.slug */
const SLUG = 2;

/** @hime5 ai-produced.fumx-sources.fumx-songs */
const fumxSongs = import.meta.glob<string>("./catalog/*/song.fumx", {
  query: "?song-json",
  import: "default",
});

/** @hime5 ai-produced.fumx-sources.song-runtime */
const songRuntime = ManagedRuntime.make(FetchHttpClient.layer);

const songAt = (url: string): Effect.Effect<FumxSong, never, HttpClient.HttpClient> =>
  HttpClient.get(url).pipe(
    Effect.flatMap((response) => response.text),
    Effect.flatMap((text) =>
      Effect.promise(() => import("#/song/song-json.ts")).pipe(
        Effect.flatMap(({ decodeSong }) => decodeSong(text)),
      ),
    ),
    Effect.orDie,
  );

const songLoad = (load: () => Promise<string>) => (): Promise<FumxSong> =>
  songRuntime.runPromise(Effect.promise(load).pipe(Effect.flatMap(songAt)));

/** @hime5 ai-produced.fumx-sources.plugin-modules */
const pluginModules = import.meta.glob<FumxPlugin>("./catalog/*/plugins/*.ts", {
  import: "plugin",
});

const slugOf = (path: string): Option.Option<string> => Arr.get(Str.split(path, "/"), SLUG);

export const bySlug = <Value>(found: Readonly<Record<string, Value>>): ReadonlyMap<string, Value> =>
  new Map(
    pipe(
      Rec.toEntries(found),
      Arr.flatMap(([path, value]) =>
        pipe(
          slugOf(path),
          Option.map((slug): readonly [string, Value] => [slug, value]),
          Option.toArray,
        ),
      ),
    ),
  );

/** @hime5 ai-produced.fumx-sources.fumx-by-slug */
export const fumxBySlug: ReadonlyMap<string, () => Promise<FumxSong>> = new Map(
  pipe(
    [...bySlug(fumxSongs)],
    Arr.map(([slug, load]): readonly [string, () => Promise<FumxSong>] => [slug, songLoad(load)]),
  ),
);

/** @hime5 ai-produced.fumx-sources.loaded */
type Loaded = readonly [string, FumxPlugin];

const loadedIn =
  (folder: string) =>
  ([path, load]: readonly [string, () => Promise<FumxPlugin>]): Effect.Effect<Loaded> => {
    const name = Str.slice(folder.length)(path);
    return Effect.map(Effect.promise(load), (plugin): Loaded => [name, plugin]);
  };

export const pluginsOf = (slug: string): Effect.Effect<Plugins> => {
  const folder = `./catalog/${slug}/`;
  const modules = pipe(
    Rec.toEntries(pluginModules),
    Arr.filter(([path]) => Str.startsWith(folder)(path)),
  );
  return Effect.map(
    Effect.forEach(modules, loadedIn(folder), { concurrency: "unbounded" }),
    Rec.fromEntries,
  );
};

const songLoaded = (slug: string): Effect.Effect<FumxSong> =>
  Option.match(Option.fromUndefinedOr(fumxBySlug.get(slug)), {
    onNone: () => Effect.die(slug),
    onSome: (load) => Effect.promise(load),
  });

/** @hime5 ai-produced.fumx-sources.fumx-source */
export interface FumxSource {
  readonly song: FumxSong;
  readonly plugins: Plugins;
}

export const fumxSourceOf = (slug: string): Promise<FumxSource> =>
  Effect.runPromise(
    Effect.all({ song: songLoaded(slug), plugins: pluginsOf(slug) }, { concurrency: "unbounded" }),
  );
