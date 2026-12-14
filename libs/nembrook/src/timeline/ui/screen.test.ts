import { it } from "@effect/vitest";
import { Effect } from "effect";
import { HtmlLocator, HtmlScene } from "effect/ui/html/testing";

import { explore } from "#/explore-songs/index.ts";
import { Playback } from "#/preview-audio/index.ts";
import type { Project, Work, Block } from "#/project/index.ts";
import { Selection, midiDesign, midiKey } from "#/timeline/model/index.ts";

import { SettledTable } from "./prepare-mount.ts";
import { TimelinePage } from "./timeline-page.ts";

/** @hime5 nembrook.screen.test.tunes */
const tunes = [tune({ key: "first", root: 0 }), tune({ key: "raised", root: 3 })];

/** @hime5 nembrook.screen.test.book */
const book = explore(tunes);

/** @hime5 nembrook.screen.test.project */
const project: Project = { id: "p", name: "medley", bpm: 120, layers: 2 };

/** @hime5 nembrook.screen.test.first */
const FIRST: Block = {
  id: "a",
  layer: 0,
  song: "first",
  srcBar: 8,
  bars: 4,
  at: 0,
  shift: 0,
};

/** @hime5 nembrook.screen.test.second */
const SECOND: Block = {
  id: "b",
  layer: 0,
  song: "raised",
  srcBar: 8,
  bars: 4,
  at: 4,
  shift: -3,
};

/** @hime5 nembrook.screen.test.work */
const work: Work = {
  blocks: [FIRST, SECOND],
  joins: [],
  ideas: [],
  releases: [],
  requests: [],
};

/** @hime5 nembrook.screen.test.block */
const BLOCK = HtmlLocator.role("button", { name: "raised 小節 5 から 4 小節" });

/** @hime5 nembrook.screen.test.fifth-bar */
const FIFTH_BAR = HtmlLocator.role("button", { name: "小節 5 から" });

/** @hime5 nembrook.screen.test.listen */
const LISTEN = HtmlLocator.role("button", { name: "通して聴く" });

/** @hime5 nembrook.screen.test.chosen */
const chosen = Selection.Block({ id: "b" });

/** @hime5 nembrook.screen.test.design */
const design = midiDesign({ blocks: work.blocks, bpm: project.bpm });

/** @hime5 nembrook.screen.test.preparing */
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
      .emitted({ _tag: "Selected", selection: chosen })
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
