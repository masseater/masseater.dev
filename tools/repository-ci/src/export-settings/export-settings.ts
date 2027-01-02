import { mask, setEnv } from "@r_masseater/node-repo/actions";
import {
  Array as Arr,
  Config,
  Effect,
  FileSystem,
  Option,
  Record as Rec,
  Schema,
  pipe,
} from "effect";
import { Command } from "effect/cli";

import { maskedPartsOf, parseSettings } from "./parse-settings.ts";

/** @hime5 repository-ci.export-settings.no-settings */
const NO_SETTINGS = "";

/** @hime5 repository-ci.export-settings.dispatch-inputs */
const DispatchInputs = Schema.Struct({ "hidden-settings": Schema.optionalKey(Schema.String) });

/** @hime5 repository-ci.export-settings.dispatch-event */
const DispatchEvent = Schema.fromJsonString(Schema.Struct({ inputs: DispatchInputs }));

const hiddenIn = Effect.fn(function* hiddenIn(path: string) {
  const fileSystem = yield* FileSystem.FileSystem;
  const { inputs } = yield* fileSystem
    .readFileString(path)
    .pipe(Effect.flatMap(Schema.decodeEffect(DispatchEvent)));
  const settings = yield* parseSettings(inputs["hidden-settings"] ?? NO_SETTINGS);
  yield* Effect.forEach(pipe(settings, Rec.values, Arr.flatMap(maskedPartsOf)), mask, {
    concurrency: 1,
    discard: true,
  });
  return settings;
});

/**
 * @hime5 repository-ci.export-settings.export-settings
 * @internal
 */
export const exportSettings = Command.make(
  "export-settings",
  {},
  Effect.fn(function* exportSettings() {
    const event = yield* Config.option(Config.String("GITHUB_EVENT_PATH"));
    const hidden = yield* pipe(
      event,
      Option.map(hiddenIn),
      Option.getOrElse(() => Effect.succeed({})),
    );
    const shown = yield* Config.String("SETTINGS").pipe(
      Config.withDefault(NO_SETTINGS),
      Effect.flatMap(parseSettings),
    );
    yield* setEnv({ ...shown, ...hidden });
  }),
);
