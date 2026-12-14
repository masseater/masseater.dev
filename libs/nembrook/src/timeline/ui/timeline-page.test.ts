import { expect, it } from "@effect/vitest";
import { Effect, pipe, Array as Arr } from "effect";
import { Component } from "effect/ui";
import { Story } from "effect/ui/testing";

import { WriteDocs } from "#/api/index.ts";
import { explore } from "#/explore-songs/index.ts";
import { TogglePlayback, Playback } from "#/preview-audio/index.ts";
import { RenderMidi } from "#/render-medley/index.ts";
import { Selection, TimelinePageMessage } from "#/timeline/model/index.ts";
import type { Picked } from "#/timeline/model/index.ts";

import { TimelinePage } from "./timeline-page.ts";

type Work = Picked["work"];

type Block = Picked["block"];

/** @hime5 nembrook.timeline-page.test.one */
const ONE = 1;

/** @hime5 nembrook.timeline-page.test.tunes */
const tunes = [tune({ key: "first", root: 0 }), tune({ key: "raised", root: 3 })];

/** @hime5 nembrook.timeline-page.test.project */
const project = { id: "p", name: "medley", bpm: 120, layers: 2 };

/** @hime5 nembrook.timeline-page.test.first */
const FIRST: Block = {
  id: "a",
  layer: 0,
  song: "first",
  srcBar: 8,
  bars: 4,
  at: 0,
  shift: 0,
};

/** @hime5 nembrook.timeline-page.test.second */
const SECOND: Block = {
  id: "b",
  layer: 0,
  song: "raised",
  srcBar: 8,
  bars: 4,
  at: 4,
  shift: -3,
};

/** @hime5 nembrook.timeline-page.test.work */
const work: Work = {
  blocks: [FIRST, SECOND],
  joins: [],
  ideas: [],
  releases: [],
  requests: [],
};

/** @hime5 nembrook.timeline-page.test.book */
const book = explore(tunes);

/** @hime5 nembrook.timeline-page.test.pending-command */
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

/** @hime5 nembrook.timeline-page.test.opened */
const opened = Effect.gen(function* open() {
  const story = yield* Story.make(TimelinePage, { project, selection: Selection.Nothing() });
  return story.loaded("songbook", book).loaded("work", work).loaded("playback", Playback.Idle());
});

/** @hime5 nembrook.timeline-page.test.press */
const PRESS = { id: "b", x: 100, y: 100, button: 0 } as const;

/** @hime5 nembrook.timeline-page.test.release */
const RELEASE = { x: 144, y: 146 } as const;

/** @hime5 nembrook.timeline-page.test.start */
const START = { bar: 4 } as const;

/** @hime5 nembrook.timeline-page.test.top */
const TOP = 0;

it.effect("puts four bars of the hottest part after the last block and selects them", () =>
  Effect.gen(function* body() {
    const story = yield* opened;
    story.send(TimelinePageMessage.SubmittedAddBlock({ song: "raised" })).expectExact(WriteDocs);

    expect(requested(story)).toMatchObject([
      { writes: [{ _tag: "Add", data: { song: "raised", srcBar: 8, bars: 4, at: 8, layer: 0 } }] },
    ]);

    story
      .resolve(WriteDocs, { ids: ["new"] })
      .emitted({ _tag: "Selected", selection: Selection.Block({ id: "new" }) });
  }),
);

it.effect("moves a dragged block by whole bars and lanes and keeps it selected", () =>
  Effect.gen(function* body() {
    const story = yield* opened;
    story
      .send(TimelinePageMessage.PressedBlock(PRESS))
      .send(TimelinePageMessage.MovedPointer(RELEASE))
      .send(TimelinePageMessage.ReleasedPointer())
      .expectExact(WriteDocs);

    expect(requested(story)).toMatchObject([
      { writes: [{ _tag: "Set", id: "b", data: { at: 6, layer: 1 } }] },
    ]);

    story
      .emitted({ _tag: "Selected", selection: Selection.Block({ id: "b" }) })
      .resolve(WriteDocs, { ids: ["b"] });

    expect(story.model.drag).toStrictEqual({ _tag: "Idle" });
  }),
);

it.effect("selects a block that is pressed and released in place without writing", () =>
  Effect.gen(function* body() {
    const story = yield* opened;
    story
      .send(TimelinePageMessage.PressedBlock(PRESS))
      .send(TimelinePageMessage.ReleasedPointer())
      .emitted({ _tag: "Selected", selection: Selection.Block({ id: "b" }) });
    story.expectNone();
  }),
);

it.effect("selects a block that the keyboard presses", () =>
  Effect.gen(function* body() {
    const story = yield* opened;
    story
      .send(TimelinePageMessage.ClickedBlock({ id: "a", pointerType: "" }))
      .emitted({ _tag: "Selected", selection: Selection.Block({ id: "a" }) });
  }),
);

it.effect("plays two bars on each side of a join", () =>
  Effect.gen(function* body() {
    const story = yield* opened;
    story.send(TimelinePageMessage.ClickedPlaySeam({ id: "a_b" })).expectExact(TogglePlayback);

    expect(requested(story)).toMatchObject([
      {
        id: "seam:a_b",
        clips: [
          { _tag: "Cut", at: 0, shift: 0 },
          { _tag: "Cut", at: 4, shift: -3 },
        ],
      },
    ]);

    story.resolve(TogglePlayback, Component.noop);
  }),
);

it.effect("starts listening from the clicked bar and from the top when it is clicked again", () =>
  Effect.gen(function* body() {
    const story = yield* opened;
    story.send(TimelinePageMessage.ClickedBar(START));

    expect(story.model.from).toBe(START.bar);

    story.send(TimelinePageMessage.ClickedBar(START));

    expect(story.model.from).toBe(TOP);
  }),
);

it.effect("arranges the whole table as MIDI, then plays it from the clicked bar", () =>
  Effect.gen(function* body() {
    const story = yield* opened;
    story.send(TimelinePageMessage.ClickedBar(START)).send(TimelinePageMessage.ClickedPlayMidi());
    story.expectExact(RenderMidi);

    expect(story.model.building).toBe(true);
    expect(requested(story)).toMatchObject([
      {
        design: {
          bpm: 120,
          bars: 8,
          blocks: [
            { song: "first", at: 0, bars: 4, shift: 0 },
            { song: "raised", at: 4, bars: 4, shift: -3 },
          ],
        },
      },
    ]);

    story.resolve(RenderMidi, {
      key: "design",
      problems: ["clash"],
      built: 0,
      reused: 3,
      roll: [],
    });
    story.expectExact(TogglePlayback);

    expect(requested(story)).toMatchObject([
      { id: "timeline-midi", clips: [{ _tag: "Rendered", key: "design", from: 8 }] },
    ]);
    expect(story.model).toMatchObject({ building: false, note: "", problems: ["clash"] });

    story.resolve(TogglePlayback, Component.noop);
  }),
);

it.effect("shows why the MIDI could not be made", () =>
  Effect.gen(function* body() {
    const story = yield* opened;
    story.send(TimelinePageMessage.ClickedPlayMidi()).expectExact(RenderMidi);
    story.fail(RenderMidi, "no song data for first");

    expect(story.model).toMatchObject({
      building: false,
      note: "no song data for first",
    });
  }),
);

it.effect("ignores a second press while the MIDI is being made", () =>
  Effect.gen(function* body() {
    const story = yield* opened;
    story.send(TimelinePageMessage.ClickedPlayMidi()).expectExact(RenderMidi);
    story.send(TimelinePageMessage.ClickedPlayMidi());

    expect(requested(story)).toHaveLength(ONE);

    story.fail(RenderMidi, "stopped");
  }),
);

it.effect("makes the sound ahead once the table settles, without playing it", () =>
  Effect.gen(function* body() {
    const story = yield* opened;
    story.send(
      TimelinePageMessage.SettledTable({
        key: "design",
        design: { bpm: 120, bars: 4, blocks: [] },
      }),
    );
    story.expectExact(RenderMidi);

    expect(story.model.building).toBe(false);

    story.resolve(RenderMidi, {
      key: "design",
      problems: ["clash"],
      built: 2,
      reused: 20,
      roll: [{ name: "Lead", rows: 6, path: "M0 0h1v1h-1z" }],
    });

    expect(story.model).toMatchObject({
      problems: ["clash"],
      roll: [{ name: "Lead" }],
      note: "2 区間の音を先に作りました",
    });
    expect(requested(story)).toHaveLength(TOP);
  }),
);
