import {
  Array as Arr,
  Boolean as Bool,
  Clock,
  Context,
  Effect,
  Layer,
  Random,
  Schema,
  String as Str,
  pipe,
} from "effect";
import { FetchHttpClient, HttpClient, HttpClientRequest } from "effect/http";
import type { HttpClientResponse } from "effect/http";

import type { NicoComment } from "#/tracklist/index.ts";

import { NicoError } from "./nico-error.ts";

/** @hime5 niconico-comments.nico.video */
export type Video = Readonly<{ id: number; videoId: string }>;

export class Niconico extends Context.Service<
  Niconico,
  Readonly<{
    videos: Effect.Effect<readonly Video[], NicoError>;
    comments: (videoId: string) => Effect.Effect<readonly NicoComment[], NicoError>;
  }>
>()("niconico-comments/nico/nico/Niconico") {}

/** @hime5 niconico-comments.nico.list-url */
const LIST_URL = "https://med-db.masseater.dev/data/videos.json";

/** @hime5 niconico-comments.nico.watch-api */
const WATCH_API = "https://www.nicovideo.jp/api/watch/v3_guest";

/** @hime5 niconico-comments.nico.frontend-id */
const FRONTEND_ID = "6";

/** @hime5 niconico-comments.nico.frontend-version */
const FRONTEND_VERSION = "0";

/** @hime5 niconico-comments.nico.client */
const CLIENT = "med-db-tracklist-reader (+https://med-db.masseater.dev)";

/** @hime5 niconico-comments.nico.video-key */
const VIDEO_KEY = /^(?:sm|nm|so)\d+$/u;

/** @hime5 niconico-comments.nico.snippet */
const SNIPPET = 200;

/** @hime5 niconico-comments.nico.radix */
const RADIX = 36;

/** @hime5 niconico-comments.nico.track-range */
const TRACK_RANGE = 2_000_000_000;

/** @hime5 niconico-comments.nico.none */
const NONE = 0;

/** @hime5 niconico-comments.nico.first-failing-status */
const FIRST_FAILING_STATUS = 400;

/** @hime5 niconico-comments.nico.easy */
const EASY = "easy";

/** @hime5 niconico-comments.nico.listing */
const Listing = Schema.Array(
  Schema.Struct({
    id: Schema.Int,
    videoId: Schema.NullOr(Schema.String),
    partCount: Schema.Int,
  }),
);

/** @hime5 niconico-comments.nico.target */
const Target = Schema.Struct({ id: Schema.String, fork: Schema.String });

/** @hime5 niconico-comments.nico.thread-params */
const ThreadParams = Schema.Struct({ targets: Schema.Array(Target), language: Schema.String });

/** @hime5 niconico-comments.nico.nv-comment */
const NvComment = Schema.Struct({
  server: Schema.String,
  threadKey: Schema.String,
  params: ThreadParams,
});

/** @hime5 niconico-comments.nico.watch */
const Watch = Schema.Struct({
  data: Schema.Struct({ comment: Schema.Struct({ nvComment: NvComment }) }),
});

/** @hime5 niconico-comments.nico.entry */
const Entry = Schema.Struct({ no: Schema.Finite, vposMs: Schema.Finite, body: Schema.String });

/** @hime5 niconico-comments.nico.thread */
const Thread = Schema.Struct({ fork: Schema.String, comments: Schema.Array(Entry) });

/** @hime5 niconico-comments.nico.threads */
const Threads = Schema.Struct({ data: Schema.Struct({ threads: Schema.Array(Thread) }) });

const decodeListing = Schema.decodeUnknownEffect(Listing);
const decodeWatch = Schema.decodeUnknownEffect(Watch);
const decodeThreads = Schema.decodeUnknownEffect(Threads);

const failure = (what: string, detail: string): NicoError =>
  NicoError.make({ message: `${what}: ${detail}` });

const snippetOf = (response: HttpClientResponse.HttpClientResponse): Effect.Effect<string> =>
  response.text.pipe(
    Effect.map(Str.slice(NONE, SNIPPET)),
    Effect.orElseSucceed(() => ""),
  );

const rejected = (
  what: string,
  response: HttpClientResponse.HttpClientResponse,
): Effect.Effect<never, NicoError> =>
  snippetOf(response).pipe(
    Effect.flatMap((snippet) =>
      Effect.fail(failure(what, `status ${response.status.toString()} ${snippet}`)),
    ),
  );

const jsonOf = (
  what: string,
  response: HttpClientResponse.HttpClientResponse,
): Effect.Effect<unknown, NicoError> =>
  response.json.pipe(Effect.mapError(({ message }) => failure(what, message)));

const answered = (
  what: string,
  response: HttpClientResponse.HttpClientResponse,
): Effect.Effect<unknown, NicoError> =>
  Bool.match(response.status >= FIRST_FAILING_STATUS, {
    onTrue: () => rejected(what, response),
    onFalse: () => jsonOf(what, response),
  });

const send = (
  client: HttpClient.HttpClient,
  what: string,
  request: HttpClientRequest.HttpClientRequest,
): Effect.Effect<unknown, NicoError> =>
  client.execute(request).pipe(
    Effect.mapError(({ message }) => failure(`${what} request`, message)),
    Effect.flatMap((response) => answered(what, response)),
  );

const watchRequest = (videoId: string): Effect.Effect<HttpClientRequest.HttpClientRequest> =>
  Effect.gen(function* watching() {
    const now = yield* Clock.currentTimeMillis;
    const random = yield* Random.nextIntBetween(NONE, TRACK_RANGE);
    const track = `${random.toString(RADIX)}_${now.toString()}`;
    const query = `_frontendId=${FRONTEND_ID}&_frontendVersion=${FRONTEND_VERSION}&actionTrackId=${track}`;
    return HttpClientRequest.get(`${WATCH_API}/${videoId}?${query}`).pipe(
      HttpClientRequest.setHeader("user-agent", CLIENT),
    );
  });

const threadsRequest = (watch: typeof Watch.Type): HttpClientRequest.HttpClientRequest => {
  const { server, threadKey, params } = watch.data.comment.nvComment;
  return HttpClientRequest.post(`${server}/v1/threads`).pipe(
    HttpClientRequest.setHeaders({
      "user-agent": CLIENT,
      "x-frontend-id": FRONTEND_ID,
      "x-frontend-version": FRONTEND_VERSION,
    }),
    HttpClientRequest.bodyJsonUnsafe({ params, threadKey, additionals: {} }),
  );
};

const readComments = (
  client: HttpClient.HttpClient,
  videoId: string,
): Effect.Effect<readonly NicoComment[], NicoError> =>
  Effect.gen(function* reading() {
    const request = yield* watchRequest(videoId);
    const watchJson = yield* send(client, "watch", request);
    const watch = yield* decodeWatch(watchJson).pipe(
      Effect.mapError(({ message }) => failure("watch had an unexpected shape", message)),
    );
    const threadsJson = yield* send(client, "threads", threadsRequest(watch));
    const threads = yield* decodeThreads(threadsJson).pipe(
      Effect.mapError(({ message }) => failure("threads had an unexpected shape", message)),
    );
    return pipe(
      threads.data.threads,
      Arr.filter(({ fork }) => fork !== EASY),
      Arr.flatMap(({ comments }) => comments),
    );
  });

const withoutParts = (listing: typeof Listing.Type): readonly Video[] =>
  pipe(
    listing,
    Arr.flatMap(({ id, videoId, partCount }) =>
      pipe(
        Arr.fromNullishOr(videoId),
        Arr.filter((key) => partCount === NONE && VIDEO_KEY.test(key)),
        Arr.map((key) => ({ id, videoId: key })),
      ),
    ),
  );

const videosOf = (client: HttpClient.HttpClient): Effect.Effect<readonly Video[], NicoError> =>
  send(client, "video list", HttpClientRequest.get(LIST_URL)).pipe(
    Effect.flatMap((json) =>
      decodeListing(json).pipe(
        Effect.mapError(({ message }) => failure("video list had an unexpected shape", message)),
      ),
    ),
    Effect.map(withoutParts),
  );

/** @hime5 niconico-comments.nico.live-niconico */
export const liveNiconico: Layer.Layer<Niconico> = Layer.effect(
  Niconico,
  Effect.gen(function* live() {
    const client = yield* HttpClient.HttpClient;
    return Niconico.of({
      videos: videosOf(client),
      comments: (videoId) => readComments(client, videoId),
    });
  }),
).pipe(Layer.provide(FetchHttpClient.layer));
