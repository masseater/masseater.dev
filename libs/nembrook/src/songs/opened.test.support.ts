import { Effect } from "effect";
import { Story } from "effect/ui/testing";

import { book } from "#/explore-songs/index.test.support.ts";
import { Playback } from "#/preview-audio/index.ts";
import { project, work } from "#/project/index.test.support.ts";

import { SongsPage } from "./songs-page.ts";

/** @stability experimental */
export const opened = Effect.gen(function* open() {
  const story = yield* Story.make(SongsPage, { project });
  return story.loaded("songbook", book).loaded("work", work).loaded("playback", Playback.Idle());
});
