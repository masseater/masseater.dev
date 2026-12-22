import { getRepoPublicKey } from "@distilled.cloud/github/actions";
import { CredentialsFromEnv } from "@distilled.cloud/github/Credentials";
import { Console, Effect } from "effect";
import { Command } from "effect/cli";

import { OWNER } from "#/credential/index.ts";
import { requestedRepositories } from "#/manage-repositories/index.ts";

const printKey = Effect.fn(function* printKey(repo: string) {
  const { key_id: keyId, key } = yield* getRepoPublicKey({ owner: OWNER, repo });
  yield* Console.log(`${repo}:${keyId}:${key}`);
});

/** @hime5 repositories.secret-keys-command.secret-keys */
const secretKeys = Effect.gen(function* secretKeys() {
  const repositories = yield* requestedRepositories("REPOSITORIES");
  yield* Effect.forEach(repositories, printKey, { concurrency: 1, discard: true });
});

/**
 * @hime5 repositories.secret-keys-command.command
 * @internal
 */
export const command = Command.make("secret-keys", {}, () => secretKeys).pipe(
  Command.provide(CredentialsFromEnv),
);
