import { CredentialsFromEnv } from "@distilled.cloud/github/Credentials";
import { Delete } from "@distilled.cloud/github/repos";
import { Console, Effect } from "effect";
import { Command } from "effect/cli";

import { OWNER } from "#/credential/index.ts";
import { requestedRepositories } from "#/manage-repositories/index.ts";

/** @hime5 repositories.delete-repositories-command.delete-repositories */
const deleteRepositories = Effect.gen(function* deleteRepositories() {
  const repositories = yield* requestedRepositories("REPOSITORIES");
  yield* Effect.forEach(
    repositories,
    (repo) => Delete({ owner: OWNER, repo }).pipe(Effect.andThen(Console.log(`deleted ${repo}`))),
    { concurrency: 1, discard: true },
  );
});

/**
 * @hime5 repositories.delete-repositories-command.command
 * @internal
 */
export const command = Command.make("delete-repositories", {}, () => deleteRepositories).pipe(
  Command.provide(CredentialsFromEnv),
);
