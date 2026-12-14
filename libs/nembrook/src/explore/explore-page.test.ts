import { expect, it } from "@effect/vitest";
import { Effect, pipe, Array as Arr } from "effect";
import { Story } from "effect/ui/testing";

import { WriteDocs } from "#/api/index.ts";
import { explore } from "#/explore-songs/index.ts";
import { InterpretIdea } from "#/pitch-idea/index.ts";
import { Playback } from "#/preview-audio/index.ts";
import type { Project, Work, Block } from "#/project/index.ts";

import { ExplorePage } from "./explore-page.ts";
import { ExplorePageEvents, ExplorePageMessage, Pick } from "./messages.ts";

/** @hime5 nembrook.explore-page.test.tunes */
const tunes = [tune({ key: "first", root: 0 }), tune({ key: "raised", root: 3 })];

/** @hime5 nembrook.explore-page.test.project */
const project: Project = { id: "p", name: "medley", bpm: 120, layers: 2 };

/** @hime5 nembrook.explore-page.test.first */
const FIRST: Block = {
  id: "a",
  layer: 0,
  song: "first",
  srcBar: 8,
  bars: 4,
  at: 0,
  shift: 0,
};

/** @hime5 nembrook.explore-page.test.second */
const SECOND: Block = {
  id: "b",
  layer: 0,
  song: "raised",
  srcBar: 8,
  bars: 4,
  at: 4,
  shift: -3,
};

/** @hime5 nembrook.explore-page.test.work */
const work: Work = {
  blocks: [FIRST, SECOND],
  joins: [],
  ideas: [],
  releases: [],
  requests: [],
};

/** @hime5 nembrook.explore-page.test.book */
const book = explore(tunes);

/** @hime5 nembrook.explore-page.test.pending-command */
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

/** @hime5 nembrook.explore-page.test.opened */
const opened = Effect.gen(function* open() {
  const story = yield* Story.make(ExplorePage, { project });
  return story.loaded("songbook", book).loaded("work", work).loaded("playback", Playback.Idle());
});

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
