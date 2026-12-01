import { Effect, Schema } from "effect";

const Id = Schema.Finite;

const Text = Schema.NullOr(Schema.String);

const Kind = Schema.Literals(["medley", "collab", "single", "other"]);

const Role = Schema.Literals(["audio", "video", "other"]);

const Titled = Schema.Struct({ id: Id, title: Schema.String });

const VideoCard = Schema.Struct({
  id: Id,
  title: Schema.String,
  kind: Kind,
  thumbnailUrl: Text,
});

const Staff = Schema.Struct({
  role: Role,
  person: Schema.Struct({ id: Id, name: Schema.String }),
});

const Seconds = Schema.NullOr(Schema.Finite);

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

export const VideoDetailJson = Schema.Struct({
  id: Id,
  title: Schema.String,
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

const SongUse = Schema.Struct({
  ...VideoCard.fields,
  parts: Schema.Array(
    Schema.Struct({ id: Id, position: Schema.Finite, startSec: Seconds, video: VideoCard }),
  ),
});

const QuotedUse = Schema.Struct({ ...VideoCard.fields, via: Schema.Array(VideoCard) });

const Fact = Schema.Struct({ name: Schema.String, value: Schema.String });

const Neighbor = Schema.Struct({ id: Id, title: Schema.String, count: Schema.Finite });

const Neighbors = Schema.Struct({
  orderedVideos: Schema.Finite,
  before: Schema.Array(Neighbor),
  after: Schema.Array(Neighbor),
  layered: Schema.Array(Neighbor),
});

const NO_FACTS = Effect.succeed([]);

const NO_NEIGHBORS = Effect.succeed({ orderedVideos: 0, before: [], after: [], layered: [] });

const UNKNOWN_ID = 0;

const NO_ID = Effect.succeed(UNKNOWN_ID);

const Facts = Schema.Array(Fact).pipe(Schema.withDecodingDefaultKey(NO_FACTS));

const CountedNeighbors = Neighbors.pipe(Schema.withDecodingDefaultKey(NO_NEIGHBORS));

const LastId = Schema.Finite.pipe(Schema.withDecodingDefaultKey(NO_ID));

export const SongDetailJson = Schema.Struct({
  id: Id,
  title: Schema.String,
  artist: Text,
  url: Text,
  genre: Text,
  note: Text,
  facts: Facts,
  neighbors: CountedNeighbors,
  aliases: Schema.Array(Schema.String),
  direct: Schema.Array(SongUse),
  indirect: Schema.Array(QuotedUse),
});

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

export const PersonDetailJson = Schema.Struct({
  id: Id,
  name: Schema.String,
  aliases: Schema.Array(Schema.String),
  credits: Schema.Array(Credit),
});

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

export const SongSummaryJson = Schema.Struct({
  id: Id,
  title: Schema.String,
  artist: Text,
  useCount: Schema.Finite,
  aliases: Schema.Array(Schema.String),
});

export const PersonSummaryJson = Schema.Struct({
  id: Id,
  name: Schema.String,
  creditCount: Schema.Finite,
  aliases: Schema.Array(Schema.String),
});

const Stats = Schema.Struct({
  songs: Schema.Finite,
  videos: Schema.Finite,
  parts: Schema.Finite,
  people: Schema.Finite,
  lastVideoId: LastId,
  lastSongId: LastId,
});

const RankedVideo = Schema.Struct({ ...VideoCard.fields, partCount: Schema.Finite });

const RankedSong = Schema.Struct({ id: Id, title: Schema.String, useCount: Schema.Finite });

export const HomeDataJson = Schema.Struct({
  stats: Stats,
  videos: Schema.Array(RankedVideo),
  songs: Schema.Array(RankedSong),
});

export const VideoSummariesJson = Schema.Array(VideoSummaryJson);

export const SongSummariesJson = Schema.Array(SongSummaryJson);

export const PersonSummariesJson = Schema.Array(PersonSummaryJson);

export type VideoDetail = typeof VideoDetailJson.Type;
export type SongDetail = typeof SongDetailJson.Type;
export type PersonDetail = typeof PersonDetailJson.Type;
export type VideoSummary = typeof VideoSummaryJson.Type;
export type SongSummary = typeof SongSummaryJson.Type;
export type PersonSummary = typeof PersonSummaryJson.Type;

export type SearchResults = Readonly<{
  songs: readonly SongSummary[];
  videos: readonly VideoSummary[];
  people: readonly PersonSummary[];
}>;

export const HOME_LIMITS = { videos: 8, songs: 32 } as const;

const DATA = "/data";

export const publishedData = {
  home: `${DATA}/home.json`,
  videos: `${DATA}/videos.json`,
  songs: `${DATA}/songs.json`,
  people: `${DATA}/people.json`,
  video: (id: number): string => `${DATA}/videos/${id.toString()}.json`,
  song: (id: number): string => `${DATA}/songs/${id.toString()}.json`,
  person: (id: number): string => `${DATA}/people/${id.toString()}.json`,
} as const;
