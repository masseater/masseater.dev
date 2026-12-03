import { Component } from "@effect/ui";
import { Story } from "@effect/ui/testing";
import { expect, it } from "@effect/vitest";
import { Effect } from "effect";

import { NembrookMessage } from "#/app/model/messages.ts";
import { project, work } from "#/entities/project/index.test.support.ts";
import { StopPlayback } from "#/features/preview-audio/index.ts";
import { WriteDocs } from "#/shared/api/index.ts";
import { requested } from "#/shared/lib/story.test.support.ts";

import { NembrookNoDeps } from "./frame.ts";

const OTHER = { id: "q", name: "another", bpm: 150 };

const opened = Effect.gen(function* open() {
  const story = yield* Story.make(NembrookNoDeps, {});
  return story.loaded("projects", [project, OTHER]).loaded("work", work);
});

it.effect("opens the first project when none is chosen", () =>
  Effect.gen(function* body() {
    const story = yield* opened;

    expect(story.model).toMatchObject({ project: "p", tab: "timeline" });
  }),
);

it.effect("stops the preview when the tab changes", () =>
  Effect.gen(function* body() {
    const story = yield* opened;
    story.send(NembrookMessage.ClickedTab({ tab: "explore" })).expectExact(StopPlayback);

    expect(story.model.tab).toBe("explore");

    story.resolve(StopPlayback, Component.noop);
  }),
);

it.effect("shows a placed candidate selected on the timeline", () =>
  Effect.gen(function* body() {
    const story = yield* opened;
    story
      .send(NembrookMessage.ClickedTab({ tab: "explore" }))
      .resolve(StopPlayback, Component.noop)
      .send(NembrookMessage.PlacedCandidate({ block: "new" }));

    expect(story.model).toMatchObject({
      tab: "timeline",
      selection: { _tag: "Block", id: "new" },
    });
  }),
);

it.effect("keeps the tempo when the typed one is out of range", () =>
  Effect.gen(function* body() {
    const story = yield* opened;
    story
      .send(NembrookMessage.UpdatedBpm({ value: "300" }))
      .send(NembrookMessage.ChangedBpm())
      .expectNone();

    expect(story.model.typingBpm).toBe(false);
  }),
);

it.effect("saves a typed tempo to the open project and stops the preview", () =>
  Effect.gen(function* body() {
    const story = yield* opened;
    story
      .send(NembrookMessage.UpdatedBpm({ value: "150" }))
      .send(NembrookMessage.ChangedBpm())
      .expectExact(WriteDocs, StopPlayback);

    expect(requested(story)).toMatchObject([
      { writes: [{ _tag: "Update", path: "projects", id: "p", data: { bpm: 150 } }] },
      {},
    ]);

    story.resolve(WriteDocs, { ids: ["p"] }).resolve(StopPlayback, Component.noop);
  }),
);

it.effect("opens a medley as soon as it is made", () =>
  Effect.gen(function* body() {
    const story = yield* opened;
    story
      .send(NembrookMessage.ClickedNewProject())
      .send(NembrookMessage.UpdatedName({ value: " next " }))
      .send(NembrookMessage.SubmittedProject())
      .expectExact(WriteDocs);

    expect(requested(story)).toMatchObject([
      { writes: [{ _tag: "Add", path: "projects", data: { name: "next", bpm: 170, layers: 2 } }] },
    ]);

    story
      .resolve(WriteDocs, { ids: ["n"] })
      .loaded("projects", [project, OTHER, { id: "n", name: "next", bpm: 170, layers: 2 }])
      .loaded("work", work);

    expect(story.model).toMatchObject({ project: "n", creating: false, name: "" });
  }),
);
