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
