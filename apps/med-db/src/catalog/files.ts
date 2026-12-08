import { Schema } from "effect";

/** @hime5 med-db.files.none */
const NONE = 0;

const Id = Schema.Int.check(Schema.isGreaterThan(NONE));

const Text = Schema.optionalKey(Schema.NonEmptyString);

const Seconds = Schema.optionalKey(Schema.Finite.check(Schema.isGreaterThanOrEqualTo(NONE)));

/** @hime5 med-db.files.video-kinds */
export const VIDEO_KINDS = ["medley", "collab", "single", "other"] as const;

/** @hime5 med-db.files.video-kind-label */
export const VIDEO_KIND_LABEL: Readonly<Record<(typeof VIDEO_KINDS)[number], string>> = {
  medley: "メドレー",
  collab: "合作",
  single: "単品",
  other: "その他",
};

/** @hime5 med-db.files.staff-roles-by-name */
export const STAFF_ROLE = {
  audio: "audio",
  video: "video",
  other: "other",
} as const;

/** @hime5 med-db.files.staff-roles */
export const STAFF_ROLES = [STAFF_ROLE.audio, STAFF_ROLE.video, STAFF_ROLE.other] as const;

const StaffFile = Schema.Struct({ person: Id, role: Schema.Literals(STAFF_ROLES) });

const PartFile = Schema.Struct({
  song: Schema.optionalKey(Id),
  refVideo: Schema.optionalKey(Id),
  label: Text,
  bpm: Text,
  bars: Text,
  startSec: Seconds,
  endSec: Seconds,
  note: Text,
  comment: Text,
  staff: StaffFile.pipe(Schema.Array, Schema.optionalKey),
});

export const VideoFile = Schema.Struct({
  title: Schema.NonEmptyString,
  kind: Schema.Literals(VIDEO_KINDS),
  videoId: Text,
  url: Schema.NonEmptyString,
  uploader: Text,
  publishedAt: Text,
  thumbnailUrl: Text,
  comment: Text,
  partsOrdered: Schema.optionalKey(Schema.Literal(true)),
  parts: PartFile.pipe(Schema.Array, Schema.optionalKey),
});

const Fact = Schema.Struct({ name: Schema.NonEmptyString, value: Schema.NonEmptyString });

const Aliases = Schema.NonEmptyString.pipe(Schema.Array, Schema.optionalKey);

export const SongFile = Schema.Struct({
  title: Schema.NonEmptyString,
  artist: Text,
  url: Text,
  genre: Text,
  note: Text,
  aliases: Aliases,
  facts: Fact.pipe(Schema.Array, Schema.optionalKey),
});

export const PersonFile = Schema.Struct({ name: Schema.NonEmptyString, aliases: Aliases });

export type WithId<File> = File & Readonly<{ id: number }>;

export interface CatalogFiles {
  readonly videos: readonly WithId<typeof VideoFile.Type>[];
  readonly songs: readonly WithId<typeof SongFile.Type>[];
  readonly people: readonly WithId<typeof PersonFile.Type>[];
}

export type VideoKind = (typeof VIDEO_KINDS)[number];

export type StaffRole = (typeof STAFF_ROLES)[number];
