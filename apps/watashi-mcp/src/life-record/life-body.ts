import { Schema } from "effect";

/** @hime5 watashi-mcp.life-body.times-of-day */
const TIMES_OF_DAY = ["morning", "afternoon", "evening", "night"] as const;

/** @hime5 watashi-mcp.life-body.media-types */
export const MEDIA_TYPES = [
  "book",
  "comic",
  "anime",
  "movie",
  "tv",
  "game",
  "music",
  "video",
  "podcast",
] as const;

/** @hime5 watashi-mcp.life-body.media-statuses */
export const MEDIA_STATUSES = ["want", "doing", "done", "tried", "dropped", "owned"] as const;

/** @hime5 watashi-mcp.life-body.book-id-keys */
const BOOK_ID_KEYS = ["isbn", "asin", "ndlBibId"] as const;

/** @hime5 watashi-mcp.life-body.screen-id-keys */
const SCREEN_ID_KEYS = ["tmdbId", "imdbId"] as const;

/** @hime5 watashi-mcp.life-body.media-id-keys */
export const MEDIA_ID_KEYS = {
  book: BOOK_ID_KEYS,
  comic: BOOK_ID_KEYS,
  anime: ["annictWorkId", "malId"],
  movie: SCREEN_ID_KEYS,
  tv: SCREEN_ID_KEYS,
  game: ["steamAppId", "igdbId", "nintendoEshopId"],
  music: ["musicbrainzId", "spotifyId", "appleMusicId"],
  video: ["youtubeVideoId", "niconicoVideoId"],
  podcast: ["applePodcastsId", "spotifyId"],
} as const;

/** @hime5 watashi-mcp.life-body.shared-media-id-keys */
export const SHARED_MEDIA_ID_KEYS = ["konomiKey", "url"] as const;

/** @hime5 watashi-mcp.life-body.comparisons */
const COMPARISONS = ["atLeast", "atMost"] as const;

/** @hime5 watashi-mcp.life-body.buckets-by-name */
export const LIFE_BUCKET = {
  none: "none",
  day: "day",
  week: "week",
  month: "month",
} as const;

export const GOAL_PERIOD = {
  day: LIFE_BUCKET.day,
  week: LIFE_BUCKET.week,
  month: LIFE_BUCKET.month,
} as const;

export const GOAL_PERIODS = [GOAL_PERIOD.day, GOAL_PERIOD.week, GOAL_PERIOD.month] as const;

export const BUCKETS = [
  LIFE_BUCKET.day,
  LIFE_BUCKET.week,
  LIFE_BUCKET.month,
  LIFE_BUCKET.none,
] as const;

export type Bucket = (typeof BUCKETS)[number];

/** @hime5 watashi-mcp.life-body.todo-statuses */
export const TODO_STATUSES = ["open", "done", "canceled"] as const;

/** @hime5 watashi-mcp.life-body.todo-priorities */
const TODO_PRIORITIES = ["high", "normal", "low"] as const;

/** @hime5 watashi-mcp.life-body.aggregates-by-name */
export const AGGREGATE = {
  sum: "sum",
  avg: "avg",
  last: "last",
  max: "max",
  min: "min",
} as const;

export const AGGREGATES = [
  AGGREGATE.sum,
  AGGREGATE.avg,
  AGGREGATE.last,
  AGGREGATE.max,
  AGGREGATE.min,
] as const;

/** @hime5 watashi-mcp.life-body.min-rating */
const MIN_RATING = 1;

/** @hime5 watashi-mcp.life-body.max-rating */
const MAX_RATING = 5;

/** @hime5 watashi-mcp.life-body.min-times */
const MIN_TIMES = 0;

/** @hime5 watashi-mcp.life-record.life-body.text */
const Text = Schema.NonEmptyString;

/** @hime5 watashi-mcp.life-record.life-body.time */
export const Time = Schema.NonEmptyString;

/** @hime5 watashi-mcp.life-record.life-body.ref */
export const Ref = Schema.String.check(Schema.isPattern(/^[a-z_]+:[1-9]\d{0,14}$/u)).annotate({
  description: "Such as life_event:12",
});

/** @hime5 watashi-mcp.life-record.life-body.names */
const Names = Schema.Array(Text);

/** @hime5 watashi-mcp.life-record.life-body.record-values */
const RecordValues = Schema.Record(Schema.String, Schema.Unknown).annotate({
  description:
    "Numbers to count, following the kind's valuesSchema, such as {drinks, yen} for kind met",
});

/** @hime5 watashi-mcp.life-record.life-body.media-ids */
const MediaIds = Schema.Struct({
  isbn: Schema.optionalKey(Text),
  asin: Schema.optionalKey(Text),
  ndlBibId: Schema.optionalKey(Text),
  annictWorkId: Schema.optionalKey(Text),
  malId: Schema.optionalKey(Text),
  tmdbId: Schema.optionalKey(Text),
  imdbId: Schema.optionalKey(Text),
  steamAppId: Schema.optionalKey(Text),
  igdbId: Schema.optionalKey(Text),
  nintendoEshopId: Schema.optionalKey(Text),
  musicbrainzId: Schema.optionalKey(Text),
  spotifyId: Schema.optionalKey(Text),
  appleMusicId: Schema.optionalKey(Text),
  youtubeVideoId: Schema.optionalKey(Text),
  niconicoVideoId: Schema.optionalKey(Text),
  applePodcastsId: Schema.optionalKey(Text),
  konomiKey: Schema.optionalKey(Text),
  url: Schema.optionalKey(Text),
}).annotate({
  description: "Only the ids of the mediaType's services, plus konomiKey and url",
});

/** @hime5 watashi-mcp.life-record.life-body.life-event-body */
export const LifeEventBody = Schema.Struct({
  text: Text.annotate({ description: "Close to the owner's own words" }),
  at: Time,
  until: Schema.optionalKey(Time),
  kind: Schema.optionalKey(Text),
  values: Schema.optionalKey(RecordValues),
  timeOfDay: Schema.optionalKey(Schema.Literals(TIMES_OF_DAY)),
  people: Schema.optionalKey(Names),
  place: Schema.optionalKey(Text),
  tags: Schema.optionalKey(Names),
  mediaItem: Schema.optionalKey(Ref),
});

/** @hime5 watashi-mcp.life-record.life-body.rating */
const Rating = Schema.Int.check(Schema.isBetween({ minimum: MIN_RATING, maximum: MAX_RATING }));

/** @hime5 watashi-mcp.life-record.life-body.times */
const Times = Schema.Int.check(Schema.isGreaterThanOrEqualTo(MIN_TIMES));

/** @hime5 watashi-mcp.life-record.life-body.media-item-body */
export const MediaItemBody = Schema.Struct({
  mediaType: Schema.Literals(MEDIA_TYPES),
  title: Text,
  creator: Schema.optionalKey(Text),
  status: Schema.optionalKey(Schema.Literals(MEDIA_STATUSES)),
  rating: Schema.optionalKey(Rating),
  review: Schema.optionalKey(Text),
  firstAt: Schema.optionalKey(Time),
  lastAt: Schema.optionalKey(Time),
  acquiredAt: Schema.optionalKey(Time),
  times: Schema.optionalKey(Times),
  progress: Schema.optionalKey(Text),
  ids: Schema.optionalKey(MediaIds),
  tags: Schema.optionalKey(Names),
});

/** @hime5 watashi-mcp.life-record.life-body.profile-fact-body */
export const ProfileFactBody = Schema.Struct({
  about: Schema.optionalKey(Text.annotate({ description: "self (default) or a person's name" })),
  topic: Text,
  statement: Text,
  since: Schema.optionalKey(Time),
  until: Schema.optionalKey(Time),
});

/** @hime5 watashi-mcp.life-record.life-body.metric-goal-body */
export const MetricGoalBody = Schema.Struct({
  name: Text,
  metric: Text,
  target: Schema.Finite,
  comparison: Schema.Literals(COMPARISONS),
  period: Schema.Literals(GOAL_PERIODS),
  since: Schema.optionalKey(Time),
  until: Schema.optionalKey(Time),
  active: Schema.optionalKey(Schema.Boolean),
});

/** @hime5 watashi-mcp.life-record.life-body.statement */
const Statement = Schema.Struct({
  text: Text.annotate({ description: "The owner's own words" }),
  evidence: Schema.Array(Ref),
});

/** @hime5 watashi-mcp.life-record.life-body.owner-reflection-body */
export const OwnerReflectionBody = Schema.Struct({
  from: Time,
  to: Time,
  statements: Schema.Array(Statement),
});

/** @hime5 watashi-mcp.life-record.life-body.todo-body */
export const TodoBody = Schema.Struct({
  title: Text,
  note: Schema.optionalKey(Schema.String),
  status: Schema.optionalKey(Schema.Literals(TODO_STATUSES)),
  priority: Schema.optionalKey(Schema.Literals(TODO_PRIORITIES)),
  dueAt: Schema.optionalKey(Time),
});

/** @hime5 watashi-mcp.life-record.life-body.values-schema */
const ValuesSchema = Schema.Record(Schema.String, Schema.Unknown).annotate({
  description: "JSON Schema for values. Numeric properties are metric names",
});

/** @hime5 watashi-mcp.life-record.life-body.event-kind-body */
export const EventKindBody = Schema.Struct({
  kind: Text,
  description: Schema.optionalKey(Text),
  valuesSchema: Schema.optionalKey(ValuesSchema),
});

/** @hime5 watashi-mcp.life-record.life-body.metric-definition-body */
export const MetricDefinitionBody = Schema.Struct({
  metric: Text,
  unit: Schema.optionalKey(Text),
  aggregate: Schema.optionalKey(Schema.Literals(AGGREGATES)),
  description: Schema.optionalKey(Text),
});

export type Aggregate = (typeof AGGREGATES)[number];

export type MediaType = (typeof MEDIA_TYPES)[number];
