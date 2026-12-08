import { Schema } from "effect";

const Body = Schema.Record(Schema.String, Schema.Unknown);

const Bodies = Schema.Array(Body);

export const MemoryReadOutput = Schema.Struct({
  total: Schema.Int,
  items: Bodies,
});

export const ProfileOutput = Schema.Struct({
  document: Schema.optionalKey(
    Schema.String.annotate({ description: "USER.md, the owner's profile for agents" }),
  ),
  traits: Schema.optionalKey(Schema.Record(Schema.String, Bodies)),
});
