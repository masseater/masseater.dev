import { Schema } from "effect";

/** @hime5 nimado.published.platform */
export const Platform = Schema.Enum({ nico: "nico", youtube: "youtube" } as const);

/** @hime5 nimado.published.views */
export const Views = Schema.OptionFromNullOr(Schema.Int);

/** @hime5 nimado.published.table-row */
export const TableRow = Schema.Tuple([
  Schema.Int,
  Schema.String,
  Schema.String,
  Schema.String,
  Schema.String,
  Views,
  Views,
]);

/** @hime5 nimado.published.table */
export const Table = Schema.Array(TableRow);

/** @hime5 nimado.published.video */
export const Video = Schema.Struct({ id: Schema.String, views: Views });

/** @hime5 nimado.published.song-detail */
export const SongDetail = Schema.Struct({
  id: Schema.Int,
  name: Schema.String,
  artist: Schema.String,
  type: Schema.String,
  published: Schema.String,
  nico: Schema.Array(Video),
  youtube: Schema.Array(Video),
});

/** @hime5 nimado.published.shard */
export const Shard = Schema.Array(SongDetail);

/** @hime5 nimado.published.day-views */
export const DayViews = Schema.Array(Schema.Tuple([Schema.Int, Schema.Int]));

/** @hime5 nimado.published.days */
const Days = Schema.Struct({
  nico: Schema.Array(Schema.String),
  youtube: Schema.Array(Schema.String),
});

/** @hime5 nimado.published.meta */
export const Meta = Schema.Struct({
  generatedAt: Schema.String,
  songs: Schema.Int,
  catalogComplete: Schema.Boolean,
  days: Days,
});

export type PlatformName = typeof Platform.Type;
