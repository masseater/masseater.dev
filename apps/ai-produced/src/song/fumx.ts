import { browserRuntime } from "@masseater.dev/cloudflare-account/browser-runtime";
import type { Song as DawSong } from "@masseater.dev/daw-view";
import { recordingOf, sampleFilesOf } from "@masseater.dev/fumx-studio";
import { SAMPLE_RATE } from "@masseater.dev/fumx-studio/dsp";
import type { Plugins } from "@masseater.dev/fumx-studio/plugin";
import type { Song } from "@r_masseater/fumx";
import { Array as Arr, Effect, Option, Record as Rec, pipe } from "effect";

import { factsOf } from "./song.ts";
import type { Work } from "./song.ts";

/** @hime5 ai-produced.fumx.worklets */
const worklets = import.meta.glob<string>("./fumx-worklet.ts", {
  query: "?worker&url",
  import: "default",
  eager: true,
});

/** @hime5 ai-produced.fumx.worklet */
const worklet = pipe(Rec.values(worklets), Arr.join(""));

/** @hime5 ai-produced.fumx.parts-workers */
const partsWorkers = import.meta.glob<string>("./fumx-parts-worker.ts", {
  query: "?worker&url",
  import: "default",
  eager: true,
});

/** @hime5 ai-produced.fumx.parts-worker */
const partsWorker = pipe(Rec.values(partsWorkers), Arr.join(""));

/** @hime5 ai-produced.fumx.sample-urls */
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

/** @hime5 ai-produced.fumx.listing */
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
