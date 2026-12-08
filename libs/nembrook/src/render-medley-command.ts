import { runMain } from "@r_masseater/node-repo/node-main";
import { Effect } from "effect";
import { Command, Flag } from "effect/cli";

import { arrangeFrom, requirePassing, writeRender } from "#/render-medley/index.server.ts";

/** @hime5 nembrook.render-medley-command.command */
const command = Command.make(
  "render-medley",
  {
    design: Flag.String("design").pipe(
      Flag.withDescription("JSON file with bpm, bars and the blocks of the timeline"),
    ),
    songs: Flag.String("songs").pipe(
      Flag.withDescription("Directory with one whole-song JSON file per song key"),
    ),
    soundFont: Flag.String("soundfont").pipe(Flag.withDescription("General MIDI SoundFont (.sf2)")),
    out: Flag.String("out").pipe(Flag.withDescription("Directory the render is written to")),
    stems: Flag.Boolean("stems").pipe(
      Flag.withDefault(false),
      Flag.withDescription("Also write one WAV per track"),
    ),
  },
  (job) =>
    Effect.gen(function* renderCommand() {
      const arranged = yield* arrangeFrom(job);
      const passed = yield* requirePassing(arranged);
      yield* writeRender(job, passed);
    }),
);

export const runRenderMedley = (): void => {
  command.pipe(Command.run({ version: "0.0.0" }), runMain("render-medley"));
};
