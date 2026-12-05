import type { Song as DawSong } from "@masseater.dev/daw-view";
import { recordingOf, sampleFilesOf } from "@masseater.dev/fumx-studio";
import { SAMPLE_RATE } from "@masseater.dev/fumx-studio/dsp/number";
import type { Plugins } from "@masseater.dev/fumx-studio/plugin/plugin";
import { browserRuntime } from "@r_masseater/masseater-utils/ui/browser-runtime";
import type { Song } from "@r_masseater/song-format";
import { Array as Arr, Effect, Option, Record as Rec, pipe } from "effect";

import { factsOf } from "./song.ts";
import type { Work } from "./song.ts";

const worklets = import.meta.glob<string>("./fumx-worklet.ts", {
  query: "?worker&url",
  import: "default",
  eager: true,
});

const worklet = pipe(Rec.values(worklets), Arr.join(""));

const partsWorkers = import.meta.glob<string>("./fumx-parts-worker.ts", {
  query: "?worker&url",
  import: "default",
  eager: true,
});

const partsWorker = pipe(Rec.values(partsWorkers), Arr.join(""));

const sampleUrls = import.meta.glob<string>("./catalog/*/samples/*.flac", {
  query: "?url",
  import: "default",
  eager: true,
});

const samplesOf =
  (slug: string) =>
  (song: Song): Readonly<Record<string, string>> =>
    pipe(
      sampleFilesOf(song),
      Arr.flatMap((file) =>
        pipe(
          Rec.get(sampleUrls, `./catalog/${slug}/${file}`),
          Option.map((url) => [file, url] as const),
          Option.toArray,
        ),
      ),
      Rec.fromEntries,
    );

export interface Listing {
  readonly slug: string;
  readonly work: Work;
  readonly plugins: Plugins;
}

export const dawSongOfFumx =
  ({ slug, work, plugins }: Listing) =>
  (song: Song): DawSong => {
    const recording = recordingOf({
      song,
      worklet,
      plugins,
      parts: Option.some({ url: partsWorker, song: slug }),
    });
    return {
      title: song.title,
      facts: factsOf(work),
      ...recording.structure,
      credits: work.credits,
      samples: samplesOf(slug)(song),
      sampleRate: SAMPLE_RATE,
      render: ({ signal, ...session }) =>
        browserRuntime.runPromise(Effect.scoped(recording.render(session)), { signal }),
    };
  };
