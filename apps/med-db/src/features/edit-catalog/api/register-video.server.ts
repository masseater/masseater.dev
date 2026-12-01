import { and, eq, max, or } from "drizzle-orm";
import { Array as Arr, Boolean, Effect, Option, Struct, pipe } from "effect";

import type { RegisterVideoInput, VideoDetail } from "#/entities/catalog/index.ts";
import { getVideo } from "#/entities/video/index.server.ts";
import { orMissing, query } from "#/shared/api/index.server.ts";
import { part, video } from "#/shared/db/index.ts";

import { lastPartId, partInserts, prepareParts } from "./part-write.server.ts";
import type { Prepared } from "./part-write.server.ts";
import { UNKNOWN_URL } from "./resolve.server.ts";
import type { Resolved, Step } from "./resolve.server.ts";
import { videoIdOf } from "./video-write.server.ts";

export type Registration = typeof RegisterVideoInput.Type;

type Row = Readonly<{ id: number }>;

type Registered = Readonly<{
  video: VideoDetail;
  matched: readonly Resolved[];
  created: readonly Resolved[];
}>;

const VIDEO_MISSING = "video not found";
const NO_ROWS = 0;
const NEXT = 1;

const videoIdFor = (input: Registration): Option.Option<string> =>
  Option.fromUndefinedOr(input.videoId).pipe(Option.orElse(() => videoIdOf(input.url)));

const fieldsOf = (input: Registration): Omit<Registration, "parts" | "videoId" | "append"> =>
  Struct.omit(input, ["parts", "videoId", "append"]);

const withVideoId = (input: Registration): Omit<Registration, "parts" | "append"> => ({
  ...fieldsOf(input),
  ...Option.match(videoIdFor(input), {
    onNone: () => ({}),
    onSome: (videoId) => ({ videoId }),
  }),
});

const registered = (input: Registration): Step<Option.Option<Row>> => {
  const sameId = pipe(
    videoIdFor(input),
    Option.map((videoId) => eq(video.videoId, videoId)),
    Option.toArray,
  );
  return query((db) =>
    db
      .select({ id: video.id })
      .from(video)
      .where(or(eq(video.url, input.url), ...sameId))
      .get(),
  ).pipe(Effect.map(Option.fromUndefinedOr));
};

const quotedStub = (input: Registration): Step<Option.Option<Row>> =>
  query((db) =>
    db
      .select({ id: video.id })
      .from(video)
      .where(and(eq(video.title, input.title), eq(video.url, UNKNOWN_URL)))
      .get(),
  ).pipe(Effect.map(Option.fromUndefinedOr));

const existingVideo = (input: Registration): Step<Option.Option<Row>> =>
  registered(input).pipe(
    Effect.flatMap(
      Option.match({
        onSome: (found) => Effect.succeedSome(found),
        onNone: () => quotedStub(input),
      }),
    ),
  );

type Last = Readonly<{ last: number | null }> | undefined;

const lastOf = (found: Last): number =>
  pipe(
    Option.fromUndefinedOr(found),
    Option.flatMap(({ last }) => Option.fromNullOr(last)),
    Option.getOrElse(() => NO_ROWS),
  );

const lastVideoId: Step<number> = query((db) =>
  db
    .select({ last: max(video.id) })
    .from(video)
    .get(),
).pipe(Effect.map(lastOf));

const lastPosition = (videoId: number): Step<number> =>
  query((db) =>
    db
      .select({ last: max(part.position) })
      .from(part)
      .where(eq(part.videoId, videoId))
      .get(),
  ).pipe(Effect.map(lastOf));

const summary = (resolved: readonly Resolved[]): Pick<Registered, "matched" | "created"> => {
  const unique = Arr.dedupeWith(
    resolved,
    (left, right) => left.entry === right.entry && left.id === right.id,
  );
  return {
    matched: pipe(
      unique,
      Arr.filter(({ created }) => !created),
    ),
    created: pipe(
      unique,
      Arr.filter(({ created }) => created),
    ),
  };
};

type Writing = Readonly<{
  input: Registration;
  found: Option.Option<Row>;
  videoId: number;
  parts: readonly Prepared[];
}>;

const orderedField = (count: number, appending: boolean): Readonly<{ partsOrdered?: boolean }> =>
  Boolean.match(count > NO_ROWS || !appending, {
    onFalse: () => ({}),
    onTrue: () => ({ partsOrdered: count > NO_ROWS }),
  });

const writeVideo = Effect.fn("mcp.video.write")(function* writeVideo(writing: Writing) {
  const { input, found, videoId, parts } = writing;
  const lastId = yield* lastPartId;
  const appending = input.append === true;
  const fields = {
    ...withVideoId(input),
    ...orderedField(parts.length, appending),
  };
  const lastPositionOf = yield* Boolean.match(appending, {
    onFalse: () => Effect.succeed(NO_ROWS),
    onTrue: () => lastPosition(videoId),
  });
  yield* query((db) =>
    db.batch([
      Option.match(found, {
        onNone: () => db.insert(video).values({ ...fields, id: videoId }),
        onSome: () => db.update(video).set(fields).where(eq(video.id, videoId)),
      }),
      ...Boolean.match(appending, {
        onFalse: () => [db.delete(part).where(eq(part.videoId, videoId))],
        onTrue: () => [],
      }),
      ...partInserts({ videoId, lastId, lastPosition: lastPositionOf, parts })(db),
    ]),
  );
});

export const registerVideo = Effect.fn("mcp.video.register")(function* registerVideo(
  input: Registration,
) {
  const parts = yield* prepareParts(input.parts);
  const found = yield* existingVideo(input);
  const lastVideo = yield* lastVideoId;
  const videoId = Option.match(found, { onNone: () => lastVideo + NEXT, onSome: ({ id }) => id });
  yield* writeVideo({ input, found, videoId, parts });
  const detail = yield* getVideo(videoId).pipe(orMissing(VIDEO_MISSING));
  const resolved = pipe(
    parts,
    Arr.flatMap((prepared) => prepared.resolved),
  );
  return { video: detail, ...summary(resolved) };
});
