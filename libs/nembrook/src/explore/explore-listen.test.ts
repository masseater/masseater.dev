import { expect, it } from "@effect/vitest";
import { Effect, pipe, Array as Arr } from "effect";
import { Component } from "effect/ui";
import { Story } from "effect/ui/testing";

import { explore } from "#/explore-songs/index.ts";
import { TogglePlayback, Playback } from "#/preview-audio/index.ts";
import type { Project, Work, Block } from "#/project/index.ts";

import { ExplorePage } from "./explore-page.ts";
import { ExplorePageMessage, Pick } from "./messages.ts";

/** @hime5 nembrook.explore-listen.test.tunes */
const tunes = [tune({ key: "first", root: 0 }), tune({ key: "raised", root: 3 })];

/** @hime5 nembrook.explore-listen.test.project */
const project: Project = { id: "p", name: "medley", bpm: 120, layers: 2 };

/** @hime5 nembrook.explore-listen.test.first */
const FIRST: Block = {
  id: "a",
  layer: 0,
  song: "first",
  srcBar: 8,
  bars: 4,
  at: 0,
  shift: 0,
};

/** @hime5 nembrook.explore-listen.test.second */
const SECOND: Block = {
  id: "b",
  layer: 0,
  song: "raised",
  srcBar: 8,
  bars: 4,
  at: 4,
  shift: -3,
};

/** @hime5 nembrook.explore-listen.test.work */
const work: Work = {
  blocks: [FIRST, SECOND],
  joins: [],
  ideas: [],
  releases: [],
  requests: [],
};

/** @hime5 nembrook.explore-listen.test.book */
const book = explore(tunes);

/** @hime5 nembrook.explore-listen.test.pending-command */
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

/** @hime5 nembrook.explore-listen.test.opened */
const opened = Effect.gen(function* open() {
  const story = yield* Story.make(ExplorePage, { project });
  return story.loaded("songbook", book).loaded("work", work).loaded("playback", Playback.Idle());
});

/** @hime5 nembrook.explore-listen.test.join */
const JOIN = Pick.Join({
  play: "j",
  from: { key: "first", bar: 16 },
  to: { key: "raised", bar: 8 },
  shift: -3,
});

it.effect("plays a candidate under its own id", () =>
  Effect.gen(function* body() {
    const story = yield* opened;
    story.send(ExplorePageMessage.ClickedListen({ pick: JOIN })).expectExact(TogglePlayback);

    expect(requested(story)).toMatchObject([{ id: "j", clips: [{ shift: 0 }, { shift: -3 }] }]);

    story.resolve(TogglePlayback, Component.noop);
  }),
);
