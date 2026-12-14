import { expect, it } from "@effect/vitest";
import { Effect, pipe, Array as Arr } from "effect";
import { Component } from "effect/ui";
import { HtmlLocator, HtmlScene } from "effect/ui/html/testing";

import { SendRequest } from "#/ask-claude/index.ts";
import { explore } from "#/explore-songs/index.ts";
import { Playback, TogglePlayback } from "#/preview-audio/index.ts";
import type { Project, Work, Block } from "#/project/index.ts";

import { ReleasePage } from "./release-page.ts";

/** @hime5 nembrook.release-page.test.tunes */
const tunes = [tune({ key: "first", root: 0 }), tune({ key: "raised", root: 3 })];

/** @hime5 nembrook.release-page.test.book */
const book = explore(tunes);

/** @hime5 nembrook.release-page.test.project */
const project: Project = { id: "p", name: "medley", bpm: 120, layers: 2 };

/** @hime5 nembrook.release-page.test.first */
const FIRST: Block = {
  id: "a",
  layer: 0,
  song: "first",
  srcBar: 8,
  bars: 4,
  at: 0,
  shift: 0,
};

/** @hime5 nembrook.release-page.test.second */
const SECOND: Block = {
  id: "b",
  layer: 0,
  song: "raised",
  srcBar: 8,
  bars: 4,
  at: 4,
  shift: -3,
};

/** @hime5 nembrook.release-page.test.work */
const work: Work = {
  blocks: [FIRST, SECOND],
  joins: [],
  ideas: [],
  releases: [],
  requests: [],
};

/** @hime5 nembrook.release-page.test.pending-command */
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

/** @hime5 nembrook.release-page.test.release */
const RELEASE = { id: "v6", version: "v6", exported: "2026-11-28", audio: "releases/v6.mp3" };

/** @hime5 nembrook.release-page.test.released */
const released = { ...work, releases: [RELEASE] };

/** @hime5 nembrook.release-page.test.opened */
const opened = Effect.gen(function* open() {
  const scene = yield* HtmlScene.make(ReleasePage, { project });
  return scene
    .loaded("songbook", book)
    .loaded("work", released)
    .loaded("playback", Playback.Idle());
});

it.effect("asks for the timeline to be built and checked", () =>
  Effect.gen(function* body() {
    const scene = yield* opened;
    scene
      .click(HtmlLocator.role("button", { name: "LUNA に組んで検査する" }))
      .expectExact(SendRequest);

    expect(requested(scene)).toMatchObject([{ project: "p", kind: "release" }]);

    scene.resolve(SendRequest, Component.noop);
  }),
);

it.effect("plays the exported file of a release", () =>
  Effect.gen(function* body() {
    const scene = yield* opened;
    scene.click(HtmlLocator.role("button", { name: "v6 を聴く" })).expectExact(TogglePlayback);

    expect(requested(scene)).toStrictEqual([
      { id: "rel:v6", clips: [{ _tag: "File", url: "releases/v6.mp3" }] },
    ]);

    scene.resolve(TogglePlayback, Component.noop);
  }),
);
