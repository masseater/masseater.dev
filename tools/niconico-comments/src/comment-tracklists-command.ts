import { runMain } from "@r_masseater/node-repo/node-main";
import { Array as Arr, Config, Console, Effect, Layer, Schema, String as Str, pipe } from "effect";

import { Niconico, liveNiconico } from "#/nico/index.ts";
import type { NicoError, Video } from "#/nico/index.ts";
import { candidatesOf } from "#/tracklist/index.ts";
import type { Candidate, NicoComment } from "#/tracklist/index.ts";

/** @hime5 niconico-comments.comment-tracklists-command.none */
const NONE = 0;

/** @hime5 niconico-comments.comment-tracklists-command.one */
const ONE = 1;

/** @hime5 niconico-comments.comment-tracklists-command.default-delay-ms */
const DEFAULT_DELAY_MS = 1500;

/** @hime5 niconico-comments.comment-tracklists-command.failures-shown */
const FAILURES_SHOWN = 5;

/** @hime5 niconico-comments.comment-tracklists-command.outcome */
type Outcome = Readonly<{
  id: number;
  videoId: string;
  comments: number;
  candidates: readonly Candidate[];
  error: string;
}>;

/** @hime5 niconico-comments.comment-tracklists-command.settings */
const settings = Config.all({
  offset: Config.Number("OFFSET").pipe(Config.withDefault(NONE)),
  stride: Config.Number("STRIDE").pipe(Config.withDefault(ONE)),
  limit: Config.Number("LIMIT"),
  delayMs: Config.Number("DELAY_MS").pipe(Config.withDefault(DEFAULT_DELAY_MS)),
});

const encodeJson = Schema.encodeEffect(Schema.fromJsonString(Schema.Unknown));

const printJson = (value: unknown): Effect.Effect<void> =>
  encodeJson(value).pipe(Effect.flatMap(Console.log), Effect.orDie);

const heard = (video: Video, comments: readonly NicoComment[]): Outcome => ({
  ...video,
  comments: comments.length,
  candidates: candidatesOf(comments),
  error: "",
});

const missed = (video: Video, { message }: NicoError): Outcome => ({
  ...video,
  comments: NONE,
  candidates: [],
  error: message,
});

const read = (
  niconico: Niconico["Service"],
  delayMs: number,
  video: Video,
): Effect.Effect<Outcome> =>
  niconico.comments(video.videoId).pipe(
    Effect.match({
      onSuccess: (comments) => heard(video, comments),
      onFailure: (error) => missed(video, error),
    }),
    Effect.tap(printJson),
    Effect.tap(() => Effect.sleep(delayMs)),
  );

const chosenOf = (
  all: readonly Video[],
  { offset, stride, limit }: Readonly<{ offset: number; stride: number; limit: number }>,
): readonly Video[] =>
  pipe(all, Arr.chunksOf(stride), Arr.map(Arr.headNonEmpty), Arr.drop(offset), Arr.take(limit));

const summaryOf = (outcomes: readonly Outcome[]): unknown => {
  const failed = pipe(
    outcomes,
    Arr.filter(({ error }) => Str.isNonEmpty(error)),
  );
  const listed = pipe(
    outcomes,
    Arr.filter(({ candidates }) => candidates.length > NONE),
  );
  return {
    read: outcomes.length,
    failed: failed.length,
    withTracklist: listed.length,
    failures: pipe(
      failed,
      Arr.take(FAILURES_SHOWN),
      Arr.map(({ videoId, error }) => ({ videoId, error })),
    ),
  };
};

/** @hime5 niconico-comments.comment-tracklists-command.run */
const run = Effect.gen(function* run() {
  const niconico = yield* Niconico;
  const config = yield* settings;
  const all = yield* niconico.videos;
  const chosen = chosenOf(all, config);
  yield* Console.log(
    `${all.length.toString()} videos without parts, reading ${chosen.length.toString()}`,
  );
  const outcomes = yield* Effect.forEach(chosen, (video) => read(niconico, config.delayMs, video), {
    concurrency: ONE,
  });
  yield* printJson({ summary: summaryOf(outcomes) });
});

export const runCommentTracklists = (): void => {
  Layer.build(liveNiconico).pipe(
    Effect.flatMap((context) => Effect.provideContext(run, context)),
    Effect.scoped,
    runMain("comment-tracklists"),
  );
};
