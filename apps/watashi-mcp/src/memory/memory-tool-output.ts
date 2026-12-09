import { Schema } from "effect";

/** @hime5 watashi-mcp.memory.memory-tool-output.body */
const Body = Schema.Record(Schema.String, Schema.Unknown);

/** @hime5 watashi-mcp.memory.memory-tool-output.bodies */
const Bodies = Schema.Array(Body);

/** @hime5 watashi-mcp.memory.memory-tool-output.memory-read-output */
export const MemoryReadOutput = Schema.Struct({
  total: Schema.Int,
  items: Bodies,
});

/** @hime5 watashi-mcp.memory.memory-tool-output.profile-output */
export const ProfileOutput = Schema.Struct({
  document: Schema.optionalKey(
    Schema.String.annotate({ description: "USER.md, the owner's profile for agents" }),
  ),
  traits: Schema.optionalKey(Schema.Record(Schema.String, Bodies)),
});
