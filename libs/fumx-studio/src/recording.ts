import type { RenderSession, Rendered, Structure } from "@masseater.dev/daw-view";
import type { Song } from "@r_masseater/fumx";
import { Effect, Option, pipe } from "effect";
import type { Scope } from "effect";

import { withLive, sheetOf } from "#/daw/index.ts";
import type { Plugins } from "#/plugin/index.ts";
import { renderSong } from "#/render-song/index.ts";
import type { Unplayable } from "#/render-song/index.ts";
import { rootsOf, structureOf } from "#/show-song/index.ts";

import { liveFor } from "./live.ts";
import { partsIn } from "./parts.ts";
import type { PartsWorker } from "./parts.ts";

/** @hime5 fumx-studio.recording.unshaded */
const UNSHADED = "";

export type RecordingSession = Omit<RenderSession, "signal">;

/** @hime5 fumx-studio.recording */
export interface Recording {
  readonly structure: Structure;
  readonly render: (session: RecordingSession) => Effect.Effect<Rendered, Unplayable, Scope.Scope>;
}

/** @hime5 fumx-studio.recording.studio */
export interface Studio {
  readonly song: Song;
  readonly worklet: string;
  readonly plugins: Plugins;
  readonly parts: Option.Option<PartsWorker>;
}

const renderOf = ({ song, worklet, plugins, parts }: Studio): Recording["render"] =>
  Effect.fn("fumx.song")(function* songRendered({ samples, report }: RecordingSession) {
    const sheet = sheetOf(UNSHADED)(report);
    const mastered = yield* renderSong(song, {
      samples,
      plugins,
      log: sheet.log,
      progress: sheet.progress,
      parts: pipe(
        parts,
        Option.map((worker) => partsIn(worker)(samples)),
      ),
    });
    sheet.show({ roots: rootsOf(song), auto: mastered.lanes });
    const live = yield* Option.match(mastered.live, {
      onNone: () => liveFor(worklet)(mastered),
      onSome: (given) => Effect.succeedSome(given),
    });
    const mixdown: Rendered = { left: mastered.left, right: mastered.right, take: sheet.take() };
    return withLive(mixdown)(live);
  });

export const recordingOf = (studio: Studio): Recording => ({
  structure: structureOf(studio.song),
  render: renderOf(studio),
});
