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
const Facts = Schema.Record(Schema.String, Schema.NullOr(Schema.String)).pipe(
  Schema.optionalKey,
  Schema.annotateKey({
    description:
      "Song information by name, such as 作者, リミキサー or 発売年. A string sets the item and replaces one of the same name, including one read from the source note. null removes an item set this way",
  }),
);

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
  staff: Names.annotate({
    description:
      "People in charge of the part when the source does not split audio from video, matched the same way as audio staff",
  }),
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
  parts: Schema.Array(PartInput).annotate({
    description: "The whole part table in order. Songs and people are given by name",
  }),
  append: Schema.optionalKey(Schema.Boolean).annotate({
    description:
      "Add parts after the existing ones instead of replacing the table. Use it to write a table too long for one call in chunks, the first chunk without it and the rest with it",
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

const MIN_INDEX = 0;
const MAX_TABLE_LIMIT = 150;
const NonNegative = Schema.Int.check(Schema.isGreaterThanOrEqualTo(MIN_INDEX));
const TableLimit = Schema.Int.check(
  Schema.isBetween({ minimum: MIN_ID, maximum: MAX_TABLE_LIMIT }),
);
const TABLE_LIMIT_DESCRIPTION = `How many rows to write in this call, up to ${MAX_TABLE_LIMIT.toString()}. Defaults to 100`;
const FROM_DESCRIPTION =
  "How many matching rows to skip. 0 replaces the part table, more appends after the parts already written. Continue with next from the previous result";

export const ImportSheetTableInput = Schema.Struct({
  sheetId: Schema.NonEmptyString.annotate({
    description: "Google Spreadsheet id of a publicly readable sheet",
  }),
  gid: Schema.optionalKey(Schema.Int).annotate({
    description: "Tab id from the URL (gid=). The first tab when omitted",
  }),
  videoId: Schema.NonEmptyString.annotate({
    description: "Video id of an already registered video, such as sm12345678",
  }),
  skipRows: NonNegative.annotate({
    description: "Rows before the first data row, the header included",
  }),
  matchColumn: Schema.optionalKey(NonNegative).annotate({
    description: "Keep only the rows whose cell in this column equals matchValue",
  }),
  matchValue: Text,
  titleColumn: NonNegative.annotate({ description: "Column of the song title, counted from 0" }),
  staffColumn: Schema.optionalKey(NonNegative),
  audioStaffColumn: Schema.optionalKey(NonNegative),
  videoStaffColumn: Schema.optionalKey(NonNegative),
  bpmColumn: Schema.optionalKey(NonNegative),
  labelColumn: Schema.optionalKey(NonNegative),
  from: Schema.optionalKey(NonNegative).annotate({ description: FROM_DESCRIPTION }),
  limit: Schema.optionalKey(TableLimit).annotate({ description: TABLE_LIMIT_DESCRIPTION }),
});

const SongChanges = Schema.Struct({
  entry: entry("song"),
  id: Id,
  title: Schema.optionalKey(Schema.NonEmptyString),
  artist: ClearableText,
  url: ClearableText,
  genre: ClearableText,
  note: ClearableText,
  facts: Facts,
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
  comment: ClearableText.annotate({ description: "The owner's memo. null clears it" }),
  partsOrdered: Schema.Boolean.annotate({
    description:
      "True when the part table is in the order of the video. Set automatically by register_video and import_sheet_table",
  }).pipe(Schema.optionalKey),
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
