import { Schema } from "effect";

const Body = Schema.Record(Schema.String, Schema.Unknown);

const Bodies = Schema.Array(Body);

const Resolved = Schema.Struct({
  entry: Schema.Literals(["song", "video", "person"]),
  id: Schema.Int,
  name: Schema.String,
});

const Counts = Schema.Struct({
  songs: Schema.Int,
  videos: Schema.Int,
  parts: Schema.Int,
  people: Schema.Int,
});

export const FoundOutput = Schema.Struct({
  counts: Schema.optionalKey(Counts),
  songs: Schema.optionalKey(Bodies),
  videos: Schema.optionalKey(Bodies),
  people: Schema.optionalKey(Bodies),
  truncated: Schema.optionalKey(
    Schema.Boolean.annotate({ description: "More entries matched than are listed. Narrow query" }),
  ),
});

export const EntryOutput = Schema.Struct({
  entry: Schema.String,
  detail: Body,
});

export const RegisteredOutput = Schema.Struct({
  video: Body,
  matched: Schema.Array(Resolved).annotate({ description: "Existing entries the names matched" }),
  created: Schema.Array(Resolved).annotate({
    description: "Entries created because no name matched",
  }),
});

export const RemovedOutput = Schema.Struct({
  entry: Schema.String,
  id: Schema.Int,
});

const ImportedVideo = Schema.Struct({
  videoId: Schema.String,
  id: Schema.Int,
  parts: Schema.Int,
  createdSongs: Schema.Int,
  declaredCount: Schema.optionalKey(Schema.Int),
});

export const ImportedSheetPartsOutput = Schema.Struct({
  imported: Schema.Array(ImportedVideo).annotate({
    description: "The videos whose part tables were filled in this call",
  }),
  remaining: Schema.Int.annotate({
    description: "Videos the song list covers that still have no parts. Call again until 0",
  }),
});

export const ImportedSheetTableOutput = Schema.Struct({
  videoId: Schema.String,
  total: Schema.Int.annotate({ description: "Rows with a title that matched" }),
  written: Schema.Int.annotate({ description: "Parts written in this call" }),
  next: Schema.optionalKey(Schema.Int).annotate({
    description: "Pass this as from to continue. Absent when the table is complete",
  }),
});
