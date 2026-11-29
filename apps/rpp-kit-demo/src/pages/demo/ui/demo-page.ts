import { Html } from "@effect/ui/html";
import { Schema } from "effect";

import { Playback, STOPPED, played, sought, toggled } from "#/features/play-song/index.ts";
import { Output, Playground, SourceTab, focusSourceTab } from "#/features/run-playground/index.ts";

import { Arrangement } from "./arrangement.ts";
import { DemoMessage } from "./demo-message.ts";
import { Hero, SongCredit } from "./hero.ts";

/** @stability experimental */
export const DemoPage = Html.component({
  name: "DemoPage",
  model: Schema.Struct({ playback: Playback, tab: SourceTab, output: Output }),
  message: DemoMessage,
}).make({
  init: (step) => step.set({ playback: STOPPED, tab: "main", output: Output.Pending() }),
  update: {
    Toggled: (step) => step.evolve({ playback: toggled }),
    Sought: (step, { time }) => step.evolve({ playback: (playback) => sought(playback, time) }),
    Played: (step, { event }) => step.evolve({ playback: (playback) => played(playback, event) }),
    ChoseTab: (step, { tab }) => step.evolve({ tab: () => tab }),
    MovedTab: (step, { tab }) => step.evolve({ tab: () => tab }).run(focusSourceTab(tab)),
    Reported: (step, { output }) => step.evolve({ output: () => output }),
  },
  view: (html, model) =>
    html.main.class("mx-auto flex max-w-5xl flex-col gap-12 px-4 py-12 sm:px-6").children(
      Hero(html),
      Arrangement({
        html,
        playback: model.playback,
        onToggle: DemoMessage.Toggled(),
        onSeek: (time) => DemoMessage.Sought({ time }),
        onPlayed: (event) => DemoMessage.Played({ event }),
      }),
      SongCredit(html),
      Playground({
        html,
        tab: model.tab,
        output: model.output,
        onChoose: (tab) => DemoMessage.ChoseTab({ tab }),
        onMove: (tab) => DemoMessage.MovedTab({ tab }),
        onReport: (output) => DemoMessage.Reported({ output }),
      }),
    ),
});
