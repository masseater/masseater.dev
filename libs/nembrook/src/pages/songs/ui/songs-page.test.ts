import { Component } from "@effect/ui";
import { expect, it } from "@effect/vitest";
import { Effect } from "effect";

import { SendRequest } from "#/features/ask-claude/index.ts";
import { TogglePlayback } from "#/features/preview-audio/index.ts";
import { SongsPageMessage } from "#/pages/songs/model/messages.ts";
import { requested } from "#/shared/lib/story.test.support.ts";

import { opened } from "./opened.test.support.ts";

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
