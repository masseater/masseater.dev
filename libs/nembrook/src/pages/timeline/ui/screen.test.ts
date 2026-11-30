import { HtmlLocator, HtmlScene } from "@effect/ui/html/testing";
import { it } from "@effect/vitest";
import { Effect } from "effect";

import { project, work } from "#/entities/project/index.test.support.ts";
import { book } from "#/features/explore-songs/index.test.support.ts";
import { Playback } from "#/features/preview-audio/index.ts";
import { Selection, TimelinePageEvents } from "#/pages/timeline/model/messages.ts";
import { midiDesign, midiKey } from "#/pages/timeline/model/midi-design.ts";

import { SettledTable } from "./prepare-mount.ts";
import { TimelinePage } from "./timeline-page.ts";

const BLOCK = HtmlLocator.role("button", { name: "raised 小節 5 から 4 小節" });
const FIFTH_BAR = HtmlLocator.role("button", { name: "小節 5 から" });
const LISTEN = HtmlLocator.role("button", { name: "通して聴く" });
const chosen = Selection.Block({ id: "b" });
const design = midiDesign({ blocks: work.blocks, bpm: project.bpm });
const PREPARING = SettledTable({ key: midiKey(design), design });

it.effect("shows the blocks of the project and starts listening from a clicked bar", () =>
  Effect.gen(function* body() {
    const scene = yield* HtmlScene.make(TimelinePage, { project, selection: Selection.Nothing() });
    scene
      .loaded("songbook", book)
      .loaded("work", work)
      .loaded("playback", Playback.Idle())
      .expectMount(PREPARING)
      .click(BLOCK)
      .emitted(TimelinePageEvents.Selected({ selection: chosen }))
      .click(FIFTH_BAR)
      .expect(LISTEN)
      .toHaveText("小節 5 から聴く");
  }),
);

it.effect("opens the steppers of the block that the page is told is selected", () =>
  Effect.gen(function* body() {
    const scene = yield* HtmlScene.make(TimelinePage, { project, selection: chosen });
    scene
      .loaded("songbook", book)
      .loaded("work", work)
      .loaded("playback", Playback.Idle())
      .expectMount(PREPARING)
      .expect(HtmlLocator.role("button", { name: "半音上げる" }))
      .toBeDisabled(false)
      .expect(BLOCK)
      .toHaveAttribute("aria-pressed", "true");
  }),
);
