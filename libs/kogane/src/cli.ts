import { handleHook } from "@r_masseater/agent-effect-plugins";
import { Array as Arr, Console, Effect, Path, pipe } from "effect";
import { Command, Flag } from "effect/cli";

import { SERVER_FLAG } from "#/config/index.ts";
import { promptHook } from "#/prompt-hook.ts";
import { serve } from "#/serve-suggestions/index.ts";
import { monorepoRoots, workspacesIn } from "#/workspace/index.ts";
import type { Workspace } from "#/workspace/index.ts";

/** @hime5 kogane.cli.root-concurrency */
const ROOT_CONCURRENCY = 4;

/** @hime5 kogane.cli.hook-command */
const hookCommand = Command.make("hook", {}, () => handleHook(promptHook).pipe(Effect.ignore)).pipe(
  Command.withDescription("Run as the UserPromptSubmit hook of Claude Code and Antigravity"),
);

/** @hime5 kogane.cli.serve-command */
const serveCommand = Command.make("serve", { data: Flag.String(SERVER_FLAG) }, ({ data }) =>
  serve(data),
).pipe(Command.withDescription("Keep EmbeddingGemma 2 loaded and answer the hook"));

const lineOf = ({ name, directory, description }: Workspace): string =>
  `- \`${directory}\` (${name}): ${description}`;

const sectionOf = Effect.fn("sectionOf")(function* sectionOf(root: string) {
  const path = yield* Path.Path;
  const workspaces = yield* workspacesIn(root);
  const lines = pipe(workspaces, Arr.map(lineOf));
  return Arr.join([`## ${path.basename(root)}\n`, ...lines], "\n");
});

/** @hime5 kogane.cli.index-command */
const indexCommand = Command.make(
  "index",
  { directory: Flag.String("directory").pipe(Flag.withDefault(".")) },
  ({ directory }) =>
    Effect.gen(function* index() {
      const path = yield* Path.Path;
      const roots = yield* monorepoRoots(path.resolve(directory));
      const sections = yield* Effect.forEach(roots, sectionOf, {
        concurrency: ROOT_CONCURRENCY,
      });
      yield* Console.log(Arr.join(sections, "\n\n"));
    }),
).pipe(Command.withDescription("Print every workspace with its description as Markdown"));

/** @internal */
/** @hime5 kogane.cli.kogane */
export const kogane = Command.make("kogane").pipe(
  Command.withDescription("Suggest existing monorepo workspaces to Claude Code"),
  Command.withSubcommands([hookCommand, serveCommand, indexCommand]),
);
