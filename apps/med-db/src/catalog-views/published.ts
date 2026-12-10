import { Schema } from "effect";

import { STAFF_ROLES, VIDEO_KINDS } from "#/catalog/index.ts";

/** @hime5 med-db.published.id */
const Id = Schema.Finite;

/** @hime5 med-db.published.text */
const Text = Schema.NullOr(Schema.String);

const Kind = Schema.Literals(VIDEO_KINDS);

const Role = Schema.Literals(STAFF_ROLES);

/** @hime5 med-db.published.titled */
const Titled = Schema.Struct({ id: Id, title: Schema.String });

/** @hime5 med-db.published.video-card */
const VideoCard = Schema.Struct({
  id: Id,
  title: Schema.String,
  kind: Kind,
  thumbnailUrl: Text,
});

/** @hime5 med-db.published.staff */
const Staff = Schema.Struct({
  role: Role,
  person: Schema.Struct({ id: Id, name: Schema.String }),
});

/** @hime5 med-db.published.seconds */
const Seconds = Schema.NullOr(Schema.Finite);

/** @hime5 med-db.published.video-part */
const VideoPart = Schema.Struct({
  id: Id,
  position: Schema.Finite,
  label: Text,
  bpm: Text,
  bars: Text,
  startSec: Seconds,
  note: Text,
  comment: Text,
  song: Schema.NullOr(Titled),
  refVideo: Schema.NullOr(Titled),
  staff: Schema.Array(Staff),
});

/** @hime5 med-db.published.video-detail-json */
export const VideoDetailJson = Schema.Struct({
  id: Id,
  title: Schema.String,
  pageTitle: Schema.String,
  kind: Kind,
  videoId: Text,
  url: Schema.String,
  uploader: Text,
  publishedAt: Text,
  thumbnailUrl: Text,
  comment: Text,
  parts: Schema.Array(VideoPart),
  quotedBy: Schema.Array(VideoCard),
});

/** @hime5 med-db.published.song-use */
const SongUse = Schema.Struct({
  ...VideoCard.fields,
  parts: Schema.Array(
    Schema.Struct({ id: Id, position: Schema.Finite, startSec: Seconds, video: VideoCard }),
  ),
});

/** @hime5 med-db.published.quoted-use */
const QuotedUse = Schema.Struct({ ...VideoCard.fields, via: Schema.Array(VideoCard) });

/** @hime5 med-db.published.fact */
const Fact = Schema.Struct({ name: Schema.String, value: Schema.String });

/** @hime5 med-db.published.neighbor */
const Neighbor = Schema.Struct({ id: Id, title: Schema.String, count: Schema.Finite });

/** @hime5 med-db.published.neighbors */
const Neighbors = Schema.Struct({
  orderedVideos: Schema.Finite,
  before: Schema.Array(Neighbor),
  after: Schema.Array(Neighbor),
  layered: Schema.Array(Neighbor),
});

/** @hime5 med-db.published.song-detail-json */
export const SongDetailJson = Schema.Struct({
  id: Id,
  title: Schema.String,
  pageTitle: Schema.String,
  artist: Text,
  url: Text,
  genre: Text,
  note: Text,
  facts: Schema.Array(Fact),
  neighbors: Neighbors,
  aliases: Schema.Array(Schema.String),
  direct: Schema.Array(SongUse),
  indirect: Schema.Array(QuotedUse),
});

/** @hime5 med-db.published.credit */
const Credit = Schema.Struct({
  role: Role,
  part: Schema.Struct({
    id: Id,
    position: Schema.Finite,
    label: Text,
    song: Schema.NullOr(Titled),
    video: VideoCard,
  }),
});

/** @hime5 med-db.published.person-detail-json */
export const PersonDetailJson = Schema.Struct({
  id: Id,
  name: Schema.String,
  pageTitle: Schema.String,
  aliases: Schema.Array(Schema.String),
  credits: Schema.Array(Credit),
});

/** @hime5 med-db.published.video-summary-json */
export const VideoSummaryJson = Schema.Struct({
  id: Id,
  title: Schema.String,
  kind: Kind,
  videoId: Text,
  uploader: Text,
  publishedAt: Text,
  thumbnailUrl: Text,
  partCount: Schema.Finite,
});

/** @hime5 med-db.published.song-summary-json */
export const SongSummaryJson = Schema.Struct({
  id: Id,
  title: Schema.String,
  artist: Text,
  useCount: Schema.Finite,
  aliases: Schema.Array(Schema.String),
});

/** @hime5 med-db.published.person-summary-json */
export const PersonSummaryJson = Schema.Struct({
  id: Id,
  name: Schema.String,
  creditCount: Schema.Finite,
  aliases: Schema.Array(Schema.String),
});

/** @hime5 med-db.published.stats */
const Stats = Schema.Struct({
  songs: Schema.Finite,
  videos: Schema.Finite,
  parts: Schema.Finite,
  people: Schema.Finite,
});

/** @hime5 med-db.published.ranked-video */
const RankedVideo = Schema.Struct({ ...VideoCard.fields, partCount: Schema.Finite });

/** @hime5 med-db.published.ranked-song */
const RankedSong = Schema.Struct({ id: Id, title: Schema.String, useCount: Schema.Finite });

/** @hime5 med-db.published.home-data-json */
export const HomeDataJson = Schema.Struct({
  stats: Stats,
  videos: Schema.Array(RankedVideo),
  songs: Schema.Array(RankedSong),
});

/** @hime5 med-db.published.video-summaries-json */
export const VideoSummariesJson = Schema.Array(VideoSummaryJson);

/** @hime5 med-db.published.song-summaries-json */
export const SongSummariesJson = Schema.Array(SongSummaryJson);

/** @hime5 med-db.published.person-summaries-json */
export const PersonSummariesJson = Schema.Array(PersonSummaryJson);

export type VideoDetail = typeof VideoDetailJson.Type;
export type SongDetail = typeof SongDetailJson.Type;
export type PersonDetail = typeof PersonDetailJson.Type;
export type VideoSummary = typeof VideoSummaryJson.Type;
export type SongSummary = typeof SongSummaryJson.Type;
export type PersonSummary = typeof PersonSummaryJson.Type;

/** @hime5 med-db.published.home-limits */
export const HOME_LIMITS = { videos: 8, songs: 32 } as const;

/** @hime5 med-db.published.found-song */
const FoundSong = Schema.Struct({ id: Id, title: Schema.String });

/** @hime5 med-db.published.found-person */
const FoundPerson = Schema.Struct({ id: Id, name: Schema.String });

/** @hime5 med-db.published.search-results-json */
export const SearchResultsJson = Schema.Struct({
  songs: Schema.Array(FoundSong),
  videos: VideoSummariesJson,
  people: Schema.Array(FoundPerson),
});

export type SearchResults = typeof SearchResultsJson.Type;

/** @hime5 med-db.published.picked-video */
const PickedVideo = Schema.Struct({
  ...VideoCard.fields,
  uploader: Text,
  publishedAt: Text,
});

/** @hime5 med-db.published.pickup-json */
export const PickupJson = Schema.Struct({
  videos: Schema.Array(PickedVideo),
});

/** @hime5 med-db.published.pickup-size */
export const PICKUP_SIZE = 10;

export type Pickup = typeof PickupJson.Type;
