import { Schema } from "effect";
import { UiSchema } from "effect/ui";

import { ProjectSchema } from "#/project/index.ts";

/** @hime5 nembrook.messages.song-hosts */
const SONG_HOSTS = new Set([
  "youtube.com",
  "www.youtube.com",
  "youtu.be",
  "www.youtu.be",
  "nicovideo.jp",
  "www.nicovideo.jp",
  "nico.ms",
  "www.nico.ms",
]);

export const isSongLink = (value: string): boolean => {
  if (!URL.canParse(value)) {
    return false;
  }
  const url = new URL(value);
  return url.protocol === "https:" && SONG_HOSTS.has(url.hostname);
};

/**
 * @stability experimental
 * @hime5 nembrook.songs.messages.songs-page-props
 */
export const SongsPageProps = Schema.Struct({ project: ProjectSchema });

/**
 * @stability experimental
 * @hime5 nembrook.songs.messages.songs-page-model
 */
export const SongsPageModel = Schema.Struct({ link: Schema.String, invalid: Schema.Boolean });

/** @hime5 nembrook.messages.parts */
export const PARTS = ["hot", "heat"] as const;

/**
 * @stability experimental
 * @hime5 nembrook.songs.messages.songs-page-message
 */
export const SongsPageMessage = UiSchema.TaggedEnum({
  UpdatedLink: { value: Schema.String },
  SubmittedLink: {},
  ClickedSpot: { key: Schema.String, bar: Schema.Int, part: Schema.Literals(PARTS) },
});

export type SongsMessage = typeof SongsPageMessage.Type;

export type Spot = typeof SongsPageMessage.cases.ClickedSpot.Type;

/** @hime5 nembrook.messages.plays */
const PLAYS = { hot: "hot", heat: "aud" } as const;

export const spotId = ({ key, bar, part }: Pick<Spot, "bar" | "key" | "part">): string =>
  `${PLAYS[part]}:${key}:${bar}`;
