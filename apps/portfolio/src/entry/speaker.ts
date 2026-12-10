import { Schema } from "effect";

/** @hime5 portfolio.speaker.speakers */
export const speakers = {
  masseater: { name: "masseater", avatar: "/avatars/masseater.png", side: "end" },
  claude: { name: "Claude", avatar: "/avatars/claude.svg", side: "start" },
} as const;

/** @hime5 portfolio.speaker.speaker-schema */
export const SpeakerSchema = Schema.Literals(["masseater", "claude"]);

export type Speaker = typeof SpeakerSchema.Type;

export type Side = (typeof speakers)[Speaker]["side"];
