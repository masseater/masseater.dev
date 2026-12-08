import { addContext, defineHook } from "@r_masseater/agent-effect-plugins";
import { Effect, Option } from "effect";

import { ask } from "#/ask-suggestions/index.ts";
import { dataDirectory } from "#/config/index.ts";

/** @internal */
/** @hime5 kogane.prompt-hook.prompt-hook */
export const promptHook = defineHook({
  entry: import.meta.url,
  on: { UserPromptSubmit: { timeout: 15 } },
  command: ["dist/main.mjs", "hook"],
  run: (input) =>
    Effect.gen(function* suggest() {
      const directory = yield* dataDirectory;
      const text = yield* ask(directory, { directory: input.cwd, prompt: input.prompt });
      return Option.match(text, {
        onNone: () => ({}),
        onSome: (found) => addContext("UserPromptSubmit", found),
      });
    }).pipe(Effect.orElseSucceed(() => ({}))),
});
