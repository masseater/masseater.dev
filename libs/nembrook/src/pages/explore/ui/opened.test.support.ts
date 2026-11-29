import { Story } from "@effect/ui/testing";
import { Effect } from "effect";

import { project, work } from "#/entities/project/index.test.support.ts";
import { book } from "#/features/explore-songs/index.test.support.ts";
import { Playback } from "#/features/preview-audio/index.ts";

import { ExplorePage } from "./explore-page.ts";

/** @stability experimental */
export const opened = Effect.gen(function* open() {
  const story = yield* Story.make(ExplorePage, { project });
  return story.loaded("songbook", book).loaded("work", work).loaded("playback", Playback.Idle());
});
