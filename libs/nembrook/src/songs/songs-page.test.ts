import { expect, it } from "@effect/vitest";
import { Effect, pipe, Array as Arr } from "effect";
import { Component } from "effect/ui";
import { Story } from "effect/ui/testing";

import { SendRequest } from "#/ask-claude/index.ts";
import { explore } from "#/explore-songs/index.ts";
import { TogglePlayback, Playback } from "#/preview-audio/index.ts";
import type { Project, Work, Block } from "#/project/index.ts";
import { SongsPageMessage } from "#/songs/messages.ts";

import { SongsPage } from "./songs-page.ts";

/** @hime5 nembrook.songs-page.test.tunes */
const tunes = [tune({ key: "first", root: 0 }), tune({ key: "raised", root: 3 })];

/** @hime5 nembrook.songs-page.test.project */
const project: Project = { id: "p", name: "medley", bpm: 120, layers: 2 };

/** @hime5 nembrook.songs-page.test.first */
const FIRST: Block = {
  id: "a",
  layer: 0,
  song: "first",
  srcBar: 8,
  bars: 4,
  at: 0,
  shift: 0,
};

/** @hime5 nembrook.songs-page.test.second */
const SECOND: Block = {
  id: "b",
  layer: 0,
  song: "raised",
  srcBar: 8,
  bars: 4,
  at: 4,
  shift: -3,
};

/** @hime5 nembrook.songs-page.test.work */
const work: Work = {
  blocks: [FIRST, SECOND],
  joins: [],
  ideas: [],
  releases: [],
  requests: [],
};

/** @hime5 nembrook.songs-page.test.book */
const book = explore(tunes);

/** @hime5 nembrook.songs-page.test.pending-command */
interface PendingCommand {
  readonly command: { readonly args: unknown };
}

const requested = ({
  pending,
}: {
  readonly pending: readonly PendingCommand[];
}): readonly unknown[] =>
  pipe(
    pending,
    Arr.map(({ command }) => command.args),
  );

/** @hime5 nembrook.songs-page.test.opened */
const opened = Effect.gen(function* open() {
  const story = yield* Story.make(SongsPage, { project });
  return story.loaded("songbook", book).loaded("work", work).loaded("playback", Playback.Idle());
});

/** @hime5 nembrook.songs-page.test.link */
const LINK = "https://www.nicovideo.jp/watch/sm9";

it.effect("refuses a link that is not a video and asks for nothing", () =>
  Effect.gen(function* body() {
    const story = yield* opened;
    story
      .send(SongsPageMessage.UpdatedLink({ value: "https://example.com/song" }))
      .send(SongsPageMessage.SubmittedLink())
      .expectNone();

    expect(story.model.invalid).toBe(true);
  }),
);

it.effect("asks for a song by its link and clears the field", () =>
  Effect.gen(function* body() {
    const story = yield* opened;
    story
      .send(SongsPageMessage.UpdatedLink({ value: ` ${LINK} ` }))
      .send(SongsPageMessage.SubmittedLink())
      .expectExact(SendRequest);

    expect(requested(story)).toMatchObject([{ project: "p", kind: "add-song", url: LINK }]);
    expect(story.model).toStrictEqual({ link: "", invalid: false });

    story.resolve(SendRequest, Component.noop);
  }),
);

it.effect("plays eight bars of a hot part from the original", () =>
  Effect.gen(function* body() {
    const story = yield* opened;
    story
      .send(SongsPageMessage.ClickedSpot({ key: "first", bar: 8, part: "hot" }))
      .expectExact(TogglePlayback);

    expect(requested(story)).toMatchObject([
      { id: "hot:first:8", clips: [{ url: "audio/first.mp3", sec: 16, seconds: 16, tempo: 1 }] },
    ]);

    story.resolve(TogglePlayback, Component.noop);
  }),
);
