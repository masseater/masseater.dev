import { UiSchema } from "@effect/ui";
import { Schema } from "effect";

import { ProjectSchema } from "#/entities/project/index.ts";

export const SONG_LINK =
  /^https:\/\/(?:www\.)?(?:youtube\.com|youtu\.be|nicovideo\.jp|nico\.ms)\//u;

/** @stability experimental */
export const SongsPageProps = Schema.Struct({ project: ProjectSchema });

/** @stability experimental */
export const SongsPageModel = Schema.Struct({ link: Schema.String, invalid: Schema.Boolean });

export const PARTS = ["hot", "heat"] as const;

/** @stability experimental */
export const SongsPageMessage = UiSchema.TaggedEnum({
  UpdatedLink: { value: Schema.String },
  SubmittedLink: {},
  ClickedSpot: { key: Schema.String, bar: Schema.Int, part: Schema.Literals(PARTS) },
});

export type SongsMessage = typeof SongsPageMessage.Type;

type Spot = typeof SongsPageMessage.cases.ClickedSpot.Type;

const PLAYS = { hot: "hot", heat: "aud" } as const;

export const spotId = ({ key, bar, part }: Pick<Spot, "bar" | "key" | "part">): string =>
  `${PLAYS[part]}:${key}:${bar}`;
