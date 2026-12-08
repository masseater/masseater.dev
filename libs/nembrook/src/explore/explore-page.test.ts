import { expect, it } from "@effect/vitest";
import { Effect } from "effect";
import { Component } from "effect/ui";

import { WriteDocs } from "#/api/index.ts";
import { ExplorePageEvents, ExplorePageMessage, Pick } from "#/explore/messages.ts";
import { InterpretIdea } from "#/pitch-idea/index.ts";
import { TogglePlayback } from "#/preview-audio/index.ts";
import { requested } from "#/story.test.support.ts";

import { opened } from "./opened.test.support.ts";

/** @hime5 nembrook.explore-page.test.idea */
const IDEA = "first の上に raised を重ねる";

/** @hime5 nembrook.explore-page.test.join */
const JOIN = Pick.Join({
  play: "j",
  from: { key: "first", bar: 16 },
  to: { key: "raised", bar: 8 },
  shift: -3,
});

it.effect("places a candidate and reports the first block it added", () =>
  Effect.gen(function* body() {
    const story = yield* opened;
    story
      .send(ExplorePageMessage.ClickedPlace({ pick: JOIN }))
      .expectExact(WriteDocs)
      .resolve(WriteDocs, { ids: ["new", "next"] })
      .emitted(ExplorePageEvents.Placed({ block: "new" }));
  }),
);

it.effect("plays a candidate under its own id", () =>
  Effect.gen(function* body() {
    const story = yield* opened;
    story.send(ExplorePageMessage.ClickedListen({ pick: JOIN })).expectExact(TogglePlayback);

    expect(requested(story)).toMatchObject([{ id: "j", clips: [{ shift: 0 }, { shift: -3 }] }]);

    story.resolve(TogglePlayback, Component.noop);
  }),
);

it.effect("asks about a typed idea once and stores it as text when no songs come back", () =>
  Effect.gen(function* body() {
    const story = yield* opened;
    story
      .send(ExplorePageMessage.UpdatedIdea({ value: ` ${IDEA} ` }))
      .send(ExplorePageMessage.SubmittedIdea())
      .expectExact(InterpretIdea);

    expect(story.model.busy).toBe(true);

    story.resolve(InterpretIdea, { kind: "text", parts: [] }).expectExact(WriteDocs);

    expect(story.model).toMatchObject({ busy: false, idea: "" });
    expect(requested(story)).toMatchObject([
      { writes: [{ _tag: "Add", path: "projects/p/ideas", data: { text: IDEA, kind: "text" } }] },
    ]);

    story.resolve(WriteDocs, { ids: ["i"] });
  }),
);
