import { CredentialsFromEnv } from "@distilled.cloud/github/Credentials";
import { Delete } from "@distilled.cloud/github/repos";
import { runMainWith } from "@r_masseater/node-repo/node-main";
import { Console, Effect } from "effect";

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

export const runDeleteRepositories = (): void => {
  runMainWith({ serviceName: "delete-repositories", services: CredentialsFromEnv })(
    deleteRepositories,
  );
};
