import { Effect } from "effect";
import { Story } from "effect/ui/testing";

import { book } from "#/explore-songs/index.test.support.ts";
import { Playback } from "#/preview-audio/index.ts";
import { project, work } from "#/project/index.test.support.ts";
import { Selection } from "#/timeline/model/index.ts";

import { TimelinePage } from "./timeline-page.ts";

/**
 * @hime5 nembrook.timeline.opened.test.support.opened
 * @stability experimental
 */
export const opened = Effect.gen(function* open() {
  const story = yield* Story.make(TimelinePage, { project, selection: Selection.Nothing() });
  return story.loaded("songbook", book).loaded("work", work).loaded("playback", Playback.Idle());
});
