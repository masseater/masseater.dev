import { expect, it } from "@effect/vitest";
import { Effect } from "effect";
import { Component } from "effect/ui";
import { HtmlLocator, HtmlScene } from "effect/ui/html/testing";

import { SendRequest } from "#/ask-claude/index.ts";
import { book } from "#/explore-songs/index.test.support.ts";
import { Playback, TogglePlayback } from "#/preview-audio/index.ts";
import { project, work } from "#/project/index.test.support.ts";
import { requested } from "#/story.test.support.ts";

import { ReleasePage } from "./release-page.ts";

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
