import { Record as Rec, Schema } from "effect";

import { video } from "#/shared/db/index.ts";

const MIN_ID = 1;

const Id = Schema.Int.check(Schema.isGreaterThanOrEqualTo(MIN_ID));
const Text = Schema.optionalKey(Schema.String);
const ClearableText = Schema.String.pipe(Schema.NullOr, Schema.optionalKey);
const Kind = Schema.Literals(video.kind.enumValues).annotate({
  description: "medley, collab (joint work), single or other",
});
const Names = Schema.String.pipe(Schema.Array, Schema.optionalKey);

const entry = <Name extends string>(name: Name): Schema.Literal<Name> => Schema.Literal(name);

const THUMBNAIL_URL_DESCRIPTION =
  "Thumbnail image URL. Niconico: thumbnail_url of https://ext.nicovideo.jp/api/getthumbinfo/<id>. YouTube: https://i.ytimg.com/vi/<id>/mqdefault.jpg";

/** @msch entry-kind */
export const ENTRY = { song: "song", video: "video", person: "person" } as const;

export const ENTRY_KINDS = Rec.values(ENTRY);

export type EntryKind = (typeof ENTRY)[keyof typeof ENTRY];

export const FindInput = Schema.Struct({
  query: Text.annotate({
    description:
      "Part of a title, alias, artist, uploader, video id or person name. Empty returns the catalog counts",
  }),
  kind: Schema.optionalKey(
    Schema.Literals(ENTRY_KINDS).annotate({
      description: "Search only this kind of entry",
    }),
  ),
});

export const GetEntryInput = Schema.Struct({
  entry: Schema.Literals(["song", "video", "person"]),
  id: Id,
});

export const PartInput = Schema.Struct({
  songId: Schema.optionalKey(Id),
  songTitle: Text.annotate({
    description:
      "Title of the song used. Matches a song whose title or alias is exactly this, otherwise the song is created",
  }),
  refVideoId: Schema.optionalKey(Id),
  refVideoTitle: Text.annotate({
    description:
      "Title or video id of the quoted video. If none matches, a video without a URL is created",
  }),
  label: Text.annotate({ description: "The part name as written in the source" }),
  bpm: Text.annotate({ description: "Write ranges and several values as is, such as 140-230" }),
  bars: Text.annotate({ description: "Number of bars. Write sums as is, such as 8+16" }),
  startSec: Schema.optionalKey(Schema.Finite),
  endSec: Schema.optionalKey(Schema.Finite),
  note: Text,
  comment: ClearableText,
  audioStaff: Names.annotate({
    description: "Audio staff. Matches a person by name or alias, otherwise the person is created",
  }),
  videoStaff: Names.annotate({ description: "Video staff, matched the same way as audio staff" }),
});

export const RegisterVideoInput = Schema.Struct({
  url: Schema.NonEmptyString.annotate({
    description:
      "Watch page URL on Niconico or YouTube. An already registered video with this URL or id has its part table replaced",
  }),
  title: Schema.NonEmptyString,
  kind: Schema.optionalKey(Kind),
  videoId: Text.annotate({ description: "Such as sm12345678. Taken from url when omitted" }),
  uploader: Text,
  publishedAt: Text.annotate({ description: "YYYY-MM-DD" }),
  thumbnailUrl: Text.annotate({ description: THUMBNAIL_URL_DESCRIPTION }),
  note: Text,
  parts: Schema.Array(PartInput).annotate({
    description: "The whole part table in order. Songs and people are given by name",
  }),
});

const MAX_IMPORT_LIMIT = 20;
const IMPORT_LIMIT_DESCRIPTION = `How many videos to fill in this call, up to ${MAX_IMPORT_LIMIT.toString()}. Defaults to 10`;
const ImportLimit = Schema.Int.check(
  Schema.isBetween({ minimum: MIN_ID, maximum: MAX_IMPORT_LIMIT }),
);

export const ImportSheetPartsInput = Schema.Struct({
  limit: ImportLimit.annotate({ description: IMPORT_LIMIT_DESCRIPTION }).pipe(Schema.optionalKey),
});

const SongChanges = Schema.Struct({
  entry: entry("song"),
  id: Id,
  title: Schema.optionalKey(Schema.NonEmptyString),
  artist: ClearableText,
  url: ClearableText,
  genre: ClearableText,
  note: ClearableText,
  addAliases: Names,
  removeAliases: Names,
});

const VideoChanges = Schema.Struct({
  entry: entry("video"),
  id: Id,
  title: Schema.optionalKey(Schema.NonEmptyString),
  kind: Schema.optionalKey(Kind),
  videoId: ClearableText,
  url: Schema.optionalKey(Schema.NonEmptyString),
  uploader: ClearableText,
  publishedAt: ClearableText,
  thumbnailUrl: ClearableText.annotate({ description: THUMBNAIL_URL_DESCRIPTION }),
  note: ClearableText,
  comment: ClearableText.annotate({ description: "The owner's memo. null clears it" }),
});

const PartChanges = Schema.Struct({
  entry: entry("part"),
  id: Id.annotate({ description: "The part id from get_entry of its video" }),
  ...PartInput.fields,
});

export const CorrectEntryInput = Schema.Union([SongChanges, VideoChanges, PartChanges]);

const SongMerge = Schema.Struct({
  entry: entry("song"),
  keep: Id,
  remove: Id.annotate({ description: "Its title and aliases become aliases of keep" }),
});

const PersonMerge = Schema.Struct({
  entry: entry("person"),
  keep: Id,
  remove: Id.annotate({ description: "Its name and aliases become aliases of keep" }),
});

export const MergeEntriesInput = Schema.Union([SongMerge, PersonMerge]);

export const DeleteEntryInput = Schema.Struct({
  entry: Schema.Literals(["song", "video", "part"]).annotate({
    description: "A song keeps its parts but loses the link. A video goes with its part table",
  }),
  id: Id,
});

export type SongMergeInput = typeof SongMerge.Type;
export type PersonMergeInput = typeof PersonMerge.Type;
export type SongChangesInput = typeof SongChanges.Type;
export type VideoChangesInput = typeof VideoChanges.Type;
export type PartChangesInput = typeof PartChanges.Type;
