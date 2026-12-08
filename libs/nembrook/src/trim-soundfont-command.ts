import { runMain } from "@r_masseater/node-repo/node-main";
import { Effect, FileSystem } from "effect";
import { Command, Flag } from "effect/cli";
import { Base64 } from "effect/encoding";

import { trimmedSoundFont } from "#/render-medley/index.server.ts";

/** @hime5 nembrook.trim-soundfont-command.command */
const command = Command.make(
  "trim-soundfont",
  {
    soundFont: Flag.String("soundfont").pipe(Flag.withDescription("General MIDI SoundFont (.sf2)")),
    out: Flag.String("out").pipe(
      Flag.withDescription("File the trimmed SoundFont is written to, as Base64 text"),
    ),
  },
  ({ soundFont, out }) =>
    Effect.gen(function* trimCommand() {
      const fileSystem = yield* FileSystem.FileSystem;
      const bytes = yield* fileSystem.readFile(soundFont);
      const trimmed = yield* trimmedSoundFont(bytes);
      yield* fileSystem.writeFileString(out, Base64.encode(trimmed));
    }),
);

export const runTrimSoundfont = (): void => {
  command.pipe(Command.run({ version: "0.0.0" }), runMain("trim-soundfont"));
};
