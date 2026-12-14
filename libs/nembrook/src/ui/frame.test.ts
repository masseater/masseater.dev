import { expect, it } from "@effect/vitest";
import { Effect, pipe, Array as Arr } from "effect";
import { Component } from "effect/ui";
import { Story } from "effect/ui/testing";

import { WriteDocs } from "#/api/index.ts";
import { NembrookMessage } from "#/model/index.ts";
import { StopPlayback } from "#/preview-audio/index.ts";
import type { Project, Work, Block } from "#/project/index.ts";

import { NembrookNoDeps } from "./frame.ts";

/** @hime5 nembrook.frame.test.project */
const project: Project = { id: "p", name: "medley", bpm: 120, layers: 2 };

/** @hime5 nembrook.frame.test.first */
const FIRST: Block = {
  id: "a",
  layer: 0,
  song: "first",
  srcBar: 8,
  bars: 4,
  at: 0,
  shift: 0,
};

/** @hime5 nembrook.frame.test.second */
const SECOND: Block = {
  id: "b",
  layer: 0,
  song: "raised",
  srcBar: 8,
  bars: 4,
  at: 4,
  shift: -3,
};

/** @hime5 nembrook.frame.test.work */
const work: Work = {
  blocks: [FIRST, SECOND],
  joins: [],
  ideas: [],
  releases: [],
  requests: [],
};

/** @hime5 nembrook.frame.test.pending-command */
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

/** @hime5 nembrook.frame.test.other */
const OTHER = { id: "q", name: "another", bpm: 150 };

/** @hime5 nembrook.frame.test.opened */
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
