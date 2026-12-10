import { Schema } from "effect";

/** @hime5 three-twelve.outcome.guild */
const Guild = { guildId: Schema.String, guildName: Schema.String };

/** @hime5 three-twelve.outcome.played */
const Played = Schema.Struct({
  status: Schema.Literal("played"),
  ...Guild,
  channelName: Schema.String,
  listeners: Schema.Finite,
});

/** @hime5 three-twelve.outcome.empty */
const Empty = Schema.Struct({ status: Schema.Literal("empty"), ...Guild });

/** @hime5 three-twelve.outcome.failed */
const Failed = Schema.Struct({
  status: Schema.Literal("failed"),
  ...Guild,
  channelName: Schema.String,
  reason: Schema.String,
});

/** @hime5 three-twelve.outcome.outcomes */
export const Outcomes = Schema.Array(Schema.Union([Played, Empty, Failed]));
